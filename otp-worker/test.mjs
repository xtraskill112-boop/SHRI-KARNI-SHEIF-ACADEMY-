// Exercises the production code paths of worker.js (RS256 token check, service-account signing, Brevo call) with mocked Google/Brevo.
import { generateKeyPairSync, createSign, createVerify, randomUUID } from "node:crypto";
const worker = (await import(new URL("./worker.js", import.meta.url))).default;
const pid = "shri-karni-chef-academy", origin = `https://${pid}.web.app`;
const g = generateKeyPairSync("rsa", { modulusLength: 2048 });        // plays Google's token-signing key
const sa = generateKeyPairSync("rsa", { modulusLength: 2048 });       // plays the service account key
const kid = "k1", jwk = { ...g.publicKey.export({ format: "jwk" }), kid, alg: "RS256", use: "sig" };
const b64u = b => Buffer.from(b).toString("base64url");
const idToken = (claims) => { const h = b64u(JSON.stringify({ alg: "RS256", kid, typ: "JWT" })), p = b64u(JSON.stringify(claims)); const s = createSign("RSA-SHA256").update(h + "." + p).sign(g.privateKey); return h + "." + p + "." + b64u(s); };
const now = Math.floor(Date.now() / 1000);
const claims = { aud: pid, iss: `https://securetoken.google.com/${pid}`, sub: "uid123", email: "s@example.com", email_verified: false, iat: now, exp: now + 3600 };
let mailed = null, updated = null, saJwtOk = false;
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  if (url.includes("securetoken@system")) return new Response(JSON.stringify({ keys: [jwk] }), { headers: { "cache-control": "max-age=600" } });
  if (url === "https://oauth2.googleapis.com/token") {
    const jwt = new URLSearchParams(init.body).get("assertion"); const [h, p, s] = jwt.split(".");
    saJwtOk = createVerify("RSA-SHA256").update(h + "." + p).verify(sa.publicKey, Buffer.from(s, "base64url")) && JSON.parse(Buffer.from(p, "base64url")).iss === "sa@x.iam.gserviceaccount.com";
    return new Response(JSON.stringify({ access_token: "ya29.test", expires_in: 3600 }));
  }
  if (url.includes("accounts:update")) { updated = { auth: init.headers.authorization, body: JSON.parse(init.body) }; return new Response("{}"); }
  if (url === "https://api.brevo.com/v3/smtp/email") { mailed = { key: init.headers["api-key"], body: JSON.parse(init.body) }; return new Response("{}", { status: 201 }); }
  throw new Error("unexpected fetch " + url);
};
const store = new Map();
const env = { FIREBASE_PROJECT_ID: pid, ALLOWED_ORIGINS: origin, SENDER_NAME: "Shri Karni Chef Academy", BREVO_API_KEY: "xkeysib-test", SENDER_EMAIL: "noreply@example.com",
  GOOGLE_SA: JSON.stringify({ client_email: "sa@x.iam.gserviceaccount.com", private_key_id: "pk1", private_key: sa.privateKey.export({ type: "pkcs8", format: "pem" }) }),
  OTP: { get: async k => store.get(k) ?? null, put: async (k, v) => { store.set(k, v); } } };
const call = (path, token, body) => worker.fetch(new Request("https://skca-otp.x.workers.dev" + path, { method: "POST", headers: { origin, authorization: "Bearer " + token, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }), env).then(async r => [r.status, await r.json()]);
let fails = 0; const check = (n, ok, x = "") => { console.log((ok ? "PASS  " : "FAIL  ") + n + (x ? "  — " + x : "")); if (!ok) fails++; };

const tok = idToken(claims);
let [st, j] = await call("/send", tok);
check("Signed Firebase token accepted, code emailed", st === 200 && j.sent, JSON.stringify(j));
const code = mailed?.body.htmlContent.match(/>(\d{6})</)?.[1];
check("Brevo request has key, sender, recipient and code", mailed?.key === "xkeysib-test" && mailed.body.sender.email === "noreply@example.com" && mailed.body.to[0].email === "s@example.com" && /^\d{6}$/.test(code) && mailed.body.subject.startsWith(code));
check("Stored value is a hash, not the code", ![...store.values()].some(v => v.includes(code)));
[st, j] = await call("/send", tok); check("Second send inside a minute is refused", st === 429 && j.wait > 0);
const bad = idToken({ ...claims }).slice(0, -4) + "AAAA";
[st] = await call("/send", bad); check("Tampered token refused", st === 401);
[st] = await call("/send", idToken({ ...claims, aud: "other-project" })); check("Token for another project refused", st === 401);
[st] = await call("/send", idToken({ ...claims, exp: now - 10 })); check("Expired token refused", st === 401);
[st, j] = await call("/verify", tok, { code: code === "000000" ? "111111" : "000000" }); check("Wrong code refused", st === 400 && j.triesLeft === 4);
[st, j] = await call("/verify", tok, { code });
check("Right code verifies", st === 200 && j.verified, JSON.stringify(j));
check("Service-account JWT signed correctly", saJwtOk);
check("Firebase Auth update called with emailVerified", updated?.auth === "Bearer ya29.test" && updated.body.localId === "uid123" && updated.body.emailVerified === true);
[st, j] = await call("/verify", tok, { code }); check("Same code can't be used twice", st === 400);
// expiry
store.clear(); mailed = null;
[st] = await call("/send", idToken({ ...claims, sub: "u2" }));
const rec = JSON.parse(store.get("otp:u2")); rec.expires = Date.now() - 1; store.set("otp:u2", JSON.stringify(rec));
[st, j] = await call("/verify", idToken({ ...claims, sub: "u2" }), { code: mailed.body.htmlContent.match(/>(\d{6})</)[1] });
check("Code older than 5 minutes is refused", st === 400 && j.error === "expired");
// lockout after 5 wrong tries
store.clear(); mailed = null;
const t3 = idToken({ ...claims, sub: "u3" }); await call("/send", t3); const c3 = mailed.body.htmlContent.match(/>(\d{6})</)[1];
const wrong = c3 === "999999" ? "888888" : "999999";
for (let i = 0; i < 5; i++) await call("/verify", t3, { code: wrong });
[st, j] = await call("/verify", t3, { code: c3 }); check("After 5 wrong tries even the right code is refused", st === 400 && j.error === "locked");
console.log(fails ? fails + " failed" : "All production-path checks passed"); process.exit(fails ? 1 : 0);
