// Email OTP + automatic call-back server for Shri Karni Chef Academy (Cloudflare Worker, free plan).
//
// POST /callback {enquiryId}                                       → an OmniDimension voice agent calls the visitor back
// POST /fingerprint/...                                            → fingerprint / Face ID login (see fingerprint.js)
//
// POST /send    Authorization: Bearer <Firebase ID token>        → emails a 6-digit code to the signed-in user's email
// POST /verify  Authorization: Bearer <Firebase ID token> {code} → checks it and marks the email verified in Firebase Auth
//
// The code is made here, never in the browser. Only a salted hash is stored (Workers KV), it expires after
// 5 minutes, 5 wrong tries cancel it, and a new code can be requested once a minute (8 an hour at most).
//
// Settings (wrangler.toml vars / secrets): FIREBASE_PROJECT_ID, ALLOWED_ORIGINS, SENDER_NAME,
// BREVO_API_KEY, SENDER_EMAIL, GOOGLE_SA (service account JSON). KV binding: OTP.
// Local testing only: AUTH_EMULATOR_HOST + MAIL_MODE=log (no real email, accepts emulator tokens).

const CODE_TTL = 5 * 60 * 1000, RESEND_AFTER = 60 * 1000, MAX_TRIES = 5, MAX_SENDS_PER_HOUR = 8;
import { AGENT_NAME, agentBodies } from "./omni-agent.js";
import { fingerprint } from "./fingerprint.js";
const enc = new TextEncoder();

export default {
  async fetch(req, env) {
    const cors = corsHeaders(req, env);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url);
    const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });
    try {
      if (url.pathname === "/" && req.method === "GET") return reply(200, { ok: true, service: "email-otp" });
      if (url.pathname === "/__test/last" && env.MAIL_MODE === "log" && env.AUTH_EMULATOR_HOST) // local tests only
        return reply(200, { code: await env.OTP.get("last:" + url.searchParams.get("uid")) });
      const fp = req.method === "POST" && url.pathname.startsWith("/fingerprint/");
      if (req.method !== "POST" || !(fp || ["/send", "/verify", "/callback"].includes(url.pathname))) return reply(404, { error: "not-found" });
      if (!cors["access-control-allow-origin"]) return reply(403, { error: "origin-not-allowed" });
      if (url.pathname === "/callback") return reply(...await callback(req, env));
      if (fp) return reply(...await fingerprint(req, env, url.pathname.slice("/fingerprint/".length), { verifyIdToken, fsGet, fsPatch, serviceAccount, b64url }));

      const user = await verifyIdToken((req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""), env);
      if (!user) return reply(401, { error: "sign-in-required", message: "Please log in again." });
      if (!user.email) return reply(400, { error: "no-email", message: "This account has no email address." });
      if (user.email_verified) return reply(200, { verified: true });

      const key = "otp:" + user.sub, now = Date.now();
      const rec = JSON.parse((await env.OTP.get(key)) || "null");

      if (url.pathname === "/send") {
        const sends = rec && now - rec.windowStart < 3600e3 ? rec.sends : 0;
        if (rec && now - rec.sentAt < RESEND_AFTER) return reply(429, { error: "wait", wait: Math.ceil((RESEND_AFTER - (now - rec.sentAt)) / 1000), message: "Please wait a minute before asking for a new code." });
        if (sends >= MAX_SENDS_PER_HOUR) return reply(429, { error: "too-many", wait: Math.ceil((rec.windowStart + 3600e3 - now) / 1000), message: "Too many codes asked for. Please try again in an hour." });
        const code = sixDigits();
        await env.OTP.put(key, JSON.stringify({
          hash: await hash(user.sub, code, env), expires: now + CODE_TTL, tries: 0, sentAt: now,
          sends: sends + 1, windowStart: sends ? rec.windowStart : now
        }), { expirationTtl: 3600 });
        await sendEmail(user.email, code, env, user.sub);
        return reply(200, { sent: true, email: user.email, expiresIn: CODE_TTL / 1000, resendIn: RESEND_AFTER / 1000 });
      }

      // /verify
      const body = await req.json().catch(() => ({}));
      const code = String(body.code || "").replace(/\D/g, "");
      if (code.length !== 6) return reply(400, { error: "bad-code", message: "Enter the 6-digit code." });
      if (!rec || !rec.hash) return reply(400, { error: "no-code", message: "Please ask for a new code." });
      if (now > rec.expires) return reply(400, { error: "expired", message: "This code has expired. Please ask for a new one." });
      if (rec.tries >= MAX_TRIES) return reply(400, { error: "locked", message: "Too many wrong tries. Please ask for a new code." });
      if (!safeEqual(await hash(user.sub, code, env), rec.hash)) {
        rec.tries += 1;
        await env.OTP.put(key, JSON.stringify(rec), { expirationTtl: 3600 });
        const left = MAX_TRIES - rec.tries;
        return reply(400, { error: left ? "wrong" : "locked", triesLeft: left, message: left ? `That code is not right. ${left} ${left === 1 ? "try" : "tries"} left.` : "Too many wrong tries. Please ask for a new code." });
      }
      await markVerified(user.sub, env);
      await env.OTP.put(key, JSON.stringify({ ...rec, hash: "", verifiedAt: now }), { expirationTtl: 3600 });
      return reply(200, { verified: true });
    } catch (e) {
      console.log("error", e && e.stack || e);
      return reply(500, { error: "server", message: "Something went wrong. Please try again in a minute." });
    }
  }
};

function corsHeaders(req, env) {
  const origin = req.headers.get("origin") || "";
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
  const ok = allowed.includes(origin) || (env.AUTH_EMULATOR_HOST && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin));
  return ok ? { "access-control-allow-origin": origin, "access-control-allow-methods": "POST, GET, OPTIONS", "access-control-allow-headers": "authorization, content-type", "access-control-max-age": "86400", vary: "origin" } : { vary: "origin" };
}

function sixDigits() {
  const a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= 4294000000); // no modulo bias
  return String(a[0] % 1000000).padStart(6, "0");
}
async function hash(uid, code, env) {
  const salt = env.OTP_SECRET || serviceAccount(env).private_key_id || "skca";
  const d = await crypto.subtle.digest("SHA-256", enc.encode(`${salt}:${uid}:${code}`));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

/* ---------- Firebase ID token ---------- */
const b64urlBytes = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const b64urlJSON = s => JSON.parse(new TextDecoder().decode(b64urlBytes(s)));
let jwks = null, jwksUntil = 0;
async function verifyIdToken(token, env) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  let head, claims;
  try { head = b64urlJSON(parts[0]); claims = b64urlJSON(parts[1]); } catch (e) { return null; }
  const pid = env.FIREBASE_PROJECT_ID, now = Date.now() / 1000;
  if (claims.aud !== pid || claims.iss !== `https://securetoken.google.com/${pid}` || !claims.sub || claims.exp < now || claims.iat > now + 300) return null;
  if (env.AUTH_EMULATOR_HOST) return claims; // the Auth emulator does not sign tokens
  if (head.alg !== "RS256") return null;
  if (!jwks || Date.now() > jwksUntil) {
    const r = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
    jwks = (await r.json()).keys;
    const age = /max-age=(\d+)/.exec(r.headers.get("cache-control") || "");
    jwksUntil = Date.now() + (age ? Number(age[1]) * 1000 : 3600e3);
  }
  const jwk = jwks.find(k => k.kid === head.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlBytes(parts[2]), enc.encode(parts[0] + "." + parts[1]));
  return ok ? claims : null;
}

/* ---------- mark the email verified (Firebase Auth admin API) ---------- */
function serviceAccount(env) { try { return JSON.parse(env.GOOGLE_SA || "{}"); } catch (e) { return {}; } }
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
let gToken = null, gTokenUntil = 0;
async function googleAccessToken(env) {
  if (gToken && Date.now() < gTokenUntil) return gToken;
  const sa = serviceAccount(env);
  if (!sa.private_key || !sa.client_email) throw new Error("GOOGLE_SA secret is missing or not valid JSON");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = b64url(enc.encode(JSON.stringify({ alg: "RS256", typ: "JWT" }))) + "." + b64url(enc.encode(JSON.stringify({
    iss: sa.client_email, scope: "https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/cloud-platform",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600
  })));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const jwt = unsigned + "." + b64url(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(unsigned)));
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=" + jwt });
  const j = await r.json();
  if (!j.access_token) throw new Error("Google token: " + JSON.stringify(j));
  gToken = j.access_token; gTokenUntil = Date.now() + (j.expires_in - 120) * 1000;
  return gToken;
}
async function markVerified(uid, env) {
  const pid = env.FIREBASE_PROJECT_ID;
  const base = env.AUTH_EMULATOR_HOST ? `http://${env.AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com` : "https://identitytoolkit.googleapis.com";
  const auth = env.AUTH_EMULATOR_HOST ? "Bearer owner" : "Bearer " + await googleAccessToken(env);
  const r = await fetch(`${base}/v1/projects/${pid}/accounts:update`, { method: "POST", headers: { authorization: auth, "content-type": "application/json" }, body: JSON.stringify({ localId: uid, emailVerified: true }) });
  if (!r.ok) throw new Error("accounts:update " + r.status + " " + await r.text());
}

/* ---------- email (Brevo) ---------- */
const escHtml = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
async function sendEmail(to, code, env, uid) {
  const name = env.SENDER_NAME || "Shri Karni Chef Academy";
  if (env.MAIL_MODE === "log") { await env.OTP.put("last:" + uid, code, { expirationTtl: 600 }); console.log(`OTP for ${to}: ${code}`); return; }
  if (!env.BREVO_API_KEY || !env.SENDER_EMAIL) throw new Error("BREVO_API_KEY or SENDER_EMAIL is not set");
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f8;font-family:Arial,Helvetica,sans-serif;color:#16161d">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e7e7ef">
    <tr><td style="background:#16161d;color:#ffffff;padding:16px 24px;font-size:17px;font-weight:bold">${env.LOGO_URL ? `<img src="${escHtml(env.LOGO_URL)}" width="40" height="40" alt="" style="vertical-align:middle;margin-right:10px;border:0">` : ""}<span style="vertical-align:middle">${escHtml(name)}</span></td></tr>
    <tr><td style="padding:28px 24px 8px;font-size:16px;line-height:1.5">Your email verification code is:</td></tr>
    <tr><td style="padding:8px 24px 8px"><div style="font-size:34px;letter-spacing:10px;font-weight:bold;background:#fff1e8;color:#c2410c;border-radius:10px;padding:16px 0;text-align:center">${code}</div></td></tr>
    <tr><td style="padding:12px 24px 4px;font-size:14px;line-height:1.5;color:#40404f">This code expires in <b>5 minutes</b>. Do not share it with anyone, including the academy.</td></tr>
    <tr><td style="padding:4px 24px 24px;font-size:14px;line-height:1.5;color:#40404f">आपका वेरिफिकेशन कोड 5 मिनट में खत्म हो जाएगा। इसे किसी के साथ शेयर न करें।</td></tr>
    <tr><td style="padding:14px 24px;border-top:1px solid #e7e7ef;font-size:12px;color:#6b6b7e">If you did not create an account, you can ignore this email.</td></tr>
  </table></td></tr></table></body></html>`;
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST", headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: { name, email: env.SENDER_EMAIL }, to: [{ email: to }], subject: `${code} is your ${name} verification code`,
      htmlContent: html, textContent: `Your ${name} verification code is ${code}. It expires in 5 minutes. Do not share it with anyone.` })
  });
  if (!r.ok) throw new Error("Brevo " + r.status + " " + await r.text());
}

/* ---------- automatic call-back (OmniDimension) ---------- */
// The visitor saves an enquiry (name + mobile) in Firestore from the website, then asks for the call here with its id.
// Guards: the enquiry must exist, be under 10 minutes old and not called yet; one call per number per 6 hours,
// 3 per IP a day, a daily cap for the whole site, and calls only between 9 am and 9 pm India time.
const FS = (pid, env) => `${env && env.FIRESTORE_EMULATOR_HOST ? "http://" + env.FIRESTORE_EMULATOR_HOST : "https://firestore.googleapis.com"}/v1/projects/${pid}/databases/(default)/documents`;
const fsAuth = async env => env.FIRESTORE_EMULATOR_HOST ? "Bearer owner" : "Bearer " + await googleAccessToken(env);
const fsVal = v => v == null ? null : "stringValue" in v ? v.stringValue : "integerValue" in v ? Number(v.integerValue) : "doubleValue" in v ? v.doubleValue : "booleanValue" in v ? v.booleanValue
  : "arrayValue" in v ? (v.arrayValue.values || []).map(fsVal) : "mapValue" in v ? fsObj(v.mapValue.fields || {}) : null;
const fsObj = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, fsVal(v)]));
async function fsGet(path, env, auth) {
  const r = await fetch(`${FS(env.FIREBASE_PROJECT_ID, env)}/${path}`, auth ? { headers: { authorization: await fsAuth(env) } } : {});
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("firestore " + r.status + " " + await r.text());
  const j = await r.json();
  return Object.assign(fsObj(j.fields), { __created: Date.parse(j.createTime) || 0 }); // server time, can't be faked by the browser
}
async function fsList(path, env) {
  const r = await fetch(`${FS(env.FIREBASE_PROJECT_ID, env)}/${path}?pageSize=50`, { headers: { authorization: await fsAuth(env) } });
  return r.ok ? ((await r.json()).documents || []).map(d => fsObj(d.fields)) : [];
}
async function fsPatch(path, data, env) {
  const fields = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, typeof v === "number" ? { integerValue: String(Math.round(v)) } : typeof v === "boolean" ? { booleanValue: v } : { stringValue: String(v) }]));
  const mask = Object.keys(data).map(k => "updateMask.fieldPaths=" + encodeURIComponent(k)).join("&");
  const r = await fetch(`${FS(env.FIREBASE_PROJECT_ID, env)}/${path}?${mask}`, { method: "PATCH", headers: { authorization: await fsAuth(env), "content-type": "application/json" }, body: JSON.stringify({ fields }) });
  if (!r.ok) console.log("fsPatch", r.status, await r.text());
}
const istParts = (t = Date.now()) => { const d = new Date(t + 5.5 * 3600e3); return { day: d.toISOString().slice(0, 10), hour: d.getUTCHours() }; };
const inr = n => "Rs " + Number(n || 0).toLocaleString("en-IN");

async function callback(req, env) {
  if (!env.OMNI_API_KEY) return [503, { error: "callback-off", message: "Automatic call-back is not set up yet. The academy will call you." }];
  const body = await req.json().catch(() => ({}));
  const id = String(body.enquiryId || "");
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return [400, { error: "bad-request" }];
  // The admin's "AI call now" button: signed in as admin, no time window or rate limits, and the exact reason on failure.
  const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const admin = bearer ? (await verifyIdToken(bearer, env))?.admin === true : false;
  if (bearer && !admin) return [403, { error: "admin-only", message: "Only the admin can place this call." }];
  const site = (await fsGet("settings/site", env)) || {};
  if (site.callbackOn === false && !admin) return [200, { queued: false, reason: "off", message: "Thank you. The academy will call you back." }];
  const enq = await fsGet("enquiries/" + id, env, true);
  if (!enq) return [404, { error: "not-found" }];
  if (enq.autoCall && !admin) return [200, { queued: false, reason: "already", message: "We are already calling you." }];
  if (Date.now() - (enq.__created || 0) > 10 * 60e3 && !admin) return [400, { error: "too-old" }];
  const phone = String(enq.phone || "").replace(/\D/g, "").slice(-10);
  if (!/^[6-9]\d{9}$/.test(phone)) { await fsPatch("enquiries/" + id, { autoCall: "skipped: not an Indian mobile number" }, env); return [400, { error: "bad-phone", message: "Please enter a 10-digit Indian mobile number." }]; }

  const { day, hour } = istParts(), start = Number(env.CALL_FROM_HOUR || 9), end = Number(env.CALL_TO_HOUR || 21);
  if (!admin && (hour < start || hour >= end)) { await fsPatch("enquiries/" + id, { autoCall: "after hours: call manually" }, env); return [200, { queued: false, reason: "after-hours", message: `Thank you. The academy calls between ${start} am and ${end - 12} pm, so you will get a call in the morning.` }]; }
  const ip = req.headers.get("cf-connecting-ip") || "unknown";
  const kPhone = "cbp:" + phone, kIp = `cbi:${day}:${ip}`, kDay = "cbd:" + day;
  if (!admin && await env.OTP.get(kPhone)) { await fsPatch("enquiries/" + id, { autoCall: "skipped: called in the last 6 hours" }, env); return [200, { queued: false, reason: "recent", message: "We called this number a short while ago. The academy will reach you soon." }]; }
  const ipCount = Number(await env.OTP.get(kIp) || 0), dayCount = Number(await env.OTP.get(kDay) || 0), cap = Number(env.CALLBACK_DAILY_LIMIT || 20);
  if (!admin && (ipCount >= 3 || dayCount >= cap)) { await fsPatch("enquiries/" + id, { autoCall: "skipped: daily limit reached" }, env); return [200, { queued: false, reason: "limit", message: "Thank you. The academy will call you back soon." }]; }
  if (!admin) {
    await env.OTP.put(kPhone, "1", { expirationTtl: 6 * 3600 });
    await env.OTP.put(kIp, String(ipCount + 1), { expirationTtl: 86400 });
    await env.OTP.put(kDay, String(dayCount + 1), { expirationTtl: 2 * 86400 });
  }

  // Up-to-date facts for the agent, read from the public website data so admin edits apply at once.
  const [plans, courses] = await Promise.all([fsList("plans", env), fsList("courses", env)]);
  const planText = plans.filter(p => p.active !== false).sort((a, b) => (a.order ?? 9) - (b.order ?? 9)).map(p => `${p.name}: ${inr(p.price)} for ${p.months} month${p.months > 1 ? "s" : ""}, all courses`).join("; ") || "ask the academy";
  const courseText = courses.filter(c => c.published !== false).sort((a, b) => (a.order ?? 99) - (b.order ?? 99)).map(c => `${c.title}${c.level ? " (" + c.level + ")" : ""}: ${(c.lessons || []).length} lessons`).join("; ") || "courses are being added";
  const ctx = {
    customer_name: String(enq.name || "").slice(0, 60) || "there",
    interest: String(enq.msg || "").slice(0, 300) || "not mentioned",
    academy_name: site.name || "Shri Karni Chef Academy",
    plans: planText, courses: courseText,
    academy_phone: site.phone || "", timings: site.timings || "",
    website: `${env.SITE_URL || ""}`, free_demo: "Every course has a free demo lesson that anyone can watch on the website.",
    how_to_join: "Create a free account on the website, choose a plan, pay by UPI QR at checkout and enter the 12-digit UPI reference number. Classes open once the academy confirms the payment."
  };
  let agentId, r, j = {};
  try { agentId = await omniAgent(env); }
  catch (e) { r = { ok: false, status: e.status || 500 }; j = { message: "could not set up the call agent: " + e.message }; }
  if (agentId) {
    r = await omni(env, "/calls/dispatch", { agent_id: agentId, to_number: "+91" + phone, call_context: ctx, metadata: { enquiry_id: id, source: "website-callback" } });
    j = await r.json().catch(() => ({}));
  }
  if (!r.ok || j.success === false) {
    console.log("omni dispatch failed", r.status, JSON.stringify(j));
    if (!admin) { // a call that never went out does not count against the limits
      await env.OTP.delete(kPhone);
      await env.OTP.put(kIp, String(ipCount), { expirationTtl: 86400 });
      await env.OTP.put(kDay, String(dayCount), { expirationTtl: 2 * 86400 });
    }
    if (agentId && !env.OMNI_AGENT_ID && (r.status === 404 || /agent/i.test(JSON.stringify(j)))) await env.OTP.delete(await agentKey(env)); // look it up again next time
    const why = r.status === 401 || r.status === 403 ? "OmniDimension API key is wrong or expired"
      : r.status === 402 ? "OmniDimension balance is empty"
      : r.status === 404 ? "OmniDimension agent not found for this API key"
      : "call service error " + r.status;
    const said = String(j.message || j.error || j.detail || "").replace(/\s+/g, " ").slice(0, 120);
    const detail = `${why}${said ? ": " + said : ""}`;
    await fsPatch("enquiries/" + id, { autoCall: `failed (${detail}): call manually` }, env);
    return [200, { queued: false, reason: "failed", message: admin ? "Call not placed: " + detail : "Thank you. The academy will call you back soon." }];
  }
  await fsPatch("enquiries/" + id, { autoCall: "placed", autoCallAt: Date.now(), autoCallRequest: String(j.requestId || "") }, env);
  return [200, { queued: true, message: admin ? "AI call placed. The phone should ring within a minute." : "Thank you! You will get a call from the academy within a minute." }];
}

/* ---------- OmniDimension call agent ---------- */
const omni = (env, path, body, extra = {}) => fetch(`${env.OMNI_API_URL || "https://omnidim.io/api/v1"}${path}`, {
  method: body ? "POST" : "GET", headers: { authorization: "Bearer " + env.OMNI_API_KEY, "content-type": "application/json", ...extra },
  body: body ? JSON.stringify(body) : undefined
});
// One cached agent id per API key, so changing the key to another account finds or makes the agent there.
const agentKey = async env => "omni:agent:" + hex(await crypto.subtle.digest("SHA-256", enc.encode(env.OMNI_API_KEY))).slice(0, 16);
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
async function omniAgent(env) {
  if (env.OMNI_AGENT_ID) return Number(env.OMNI_AGENT_ID); // fixed id, set by the OMNI_AGENT_ID GitHub variable
  const key = await agentKey(env), cached = await env.OTP.get(key);
  if (cached) return Number(cached);
  const fail = async (what, res) => { const e = new Error(`${what} (${res.status}) ${(await res.text().catch(() => "")).slice(0, 160)}`); e.status = res.status; return e; };
  const list = await omni(env, "/agents?pagesize=150&name=" + encodeURIComponent(AGENT_NAME));
  if (!list.ok) throw await fail("agent list", list);
  let found = ((await list.json()).bots || []).filter(a => a.name === AGENT_NAME).sort((a, b) => b.id - a.id)[0]?.id;
  if (!found) {
    let res;
    for (const [i, body] of agentBodies().entries()) { // tuned Hinglish settings first, then the account's own defaults
      res = await omni(env, "/agents/create", body, { "Idempotency-Key": `skca-callback-agent-${key.slice(-16)}-${i}` });
      if (res.ok) { found = (await res.json()).id; break; }
      if (res.status === 401 || res.status === 402 || res.status === 403) break;
      console.log("omni agent create failed", i, res.status, await res.clone().text().catch(() => ""));
    }
    if (!found) throw await fail("agent create", res);
    console.log("created OmniDimension call agent", found);
  }
  await env.OTP.put(key, String(found));
  return Number(found);
}
