// Email OTP server for Shri Karni Chef Academy (Cloudflare Worker, free plan).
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
      if (req.method !== "POST" || !["/send", "/verify"].includes(url.pathname)) return reply(404, { error: "not-found" });
      if (!cors["access-control-allow-origin"]) return reply(403, { error: "origin-not-allowed" });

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
