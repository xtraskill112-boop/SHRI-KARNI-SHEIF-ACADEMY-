// Fingerprint / Face ID / Windows Hello login (WebAuthn passkeys) for the website, using ez-fingerprint's protocol:
//   POST /fingerprint/register/start | /register/finish   (signed in with password first: Authorization: Bearer <Firebase ID token>)
//   POST /fingerprint/login/start    | /login/finish      (no password: the device's fingerprint proves who it is)
//   POST /fingerprint/status | /fingerprint/remove        (signed in: how many devices are set up, or turn it off)
// The browser side is ez-fingerprint/client (public/js/vendor/ez-fingerprint.js). Its server part is Express-only, so
// the same four routes run here on @simplewebauthn/server, the library ez-fingerprint is built on.
//
// Safety: a fingerprint can only be added to the account that is signed in (the email comes from the ID token, never
// from the request), challenges are single-use and expire in 5 minutes, user verification (the actual fingerprint or
// face check) is required, and a successful login returns a Firebase custom token for that account only.
// Fingerprint data never leaves the phone: the server stores only each device's public key, in Firestore
// `fingerprints/{hash of email}`, which the website itself cannot read (Firestore rules).
import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse } from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";

const TTL = 300, TIMEOUT = 60000, MAX_DEVICES = 10, LOGIN_STARTS_PER_HOUR = 30;
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
const sha = async s => new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const fail = (status, code, error) => [status, { verified: false, code, error }];

export async function fingerprint(req, env, route, h) {
  const origin = req.headers.get("origin") || "";
  const rpID = new URL(origin).hostname;
  const body = await req.json().catch(() => ({}));
  const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const signedIn = async () => {
    const u = bearer ? await h.verifyIdToken(bearer, env) : null;
    return u && u.email ? { uid: u.sub, email: u.email.toLowerCase(), name: u.name || "", admin: u.admin === true } : null;
  };
  const docPath = async email => "fingerprints/" + hex(await sha("skca-fp:" + email)).slice(0, 40);
  const load = async email => {
    const d = await h.fsGet(await docPath(email), env, true);
    return d ? { uid: d.uid, email: d.email, creds: JSON.parse(d.creds || "[]") } : null;
  };
  const save = async (email, uid, creds) => h.fsPatch(await docPath(email), { uid, email, creds: JSON.stringify(creds), updatedAt: Date.now() }, env);
  const putChallenge = async (kind, data) => { const id = crypto.randomUUID(); await env.OTP.put(`ezfp:${kind}:${id}`, JSON.stringify(data), { expirationTtl: TTL }); return id; };
  const takeChallenge = async (kind, id) => {
    if (!/^[0-9a-f-]{36}$/.test(String(id || ""))) return null;
    const key = `ezfp:${kind}:${id}`, raw = await env.OTP.get(key);
    if (raw) await env.OTP.delete(key);
    const c = raw ? JSON.parse(raw) : null;
    return c && Date.now() - c.at < TTL * 1000 ? c : null;
  };
  const username = String(body.username || "").trim().toLowerCase();

  if (route === "register/start") {
    const me = await signedIn();
    if (!me) return fail(401, "SIGN_IN_REQUIRED", "Please log in with your password first, then turn on fingerprint login.");
    if (me.admin) return fail(403, "NOT_FOR_ADMIN", "Fingerprint login is for student accounts.");
    if (username !== me.email) return fail(400, "INVALID_USERNAME", "This is not the email of the account you are logged in to.");
    const rec = await load(me.email);
    const creds = rec && rec.uid === me.uid ? rec.creds : [];
    const options = await generateRegistrationOptions({
      rpName: env.SENDER_NAME || "Shri Karni Chef Academy", rpID, userName: me.email, userDisplayName: me.name || me.email,
      userID: await sha("skca-user:" + me.uid), timeout: TIMEOUT, attestationType: "none",
      excludeCredentials: creds.filter(c => c.rpID === rpID).map(c => ({ id: c.id, transports: c.transports })),
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "preferred" },
      preferredAuthenticatorType: "localDevice"
    });
    const challengeId = await putChallenge("register", { challenge: options.challenge, uid: me.uid, email: me.email, rpID, origin, at: Date.now() });
    return [200, { options, challengeId }];
  }

  if (route === "register/finish") {
    const me = await signedIn();
    if (!me) return fail(401, "SIGN_IN_REQUIRED", "Please log in with your password first.");
    const c = await takeChallenge("register", body.challengeId);
    if (!c || c.uid !== me.uid || c.email !== username || c.origin !== origin) return fail(400, "CHALLENGE_EXPIRED", "This took too long. Please try turning on fingerprint login again.");
    let v;
    try { v = await verifyRegistrationResponse({ response: body.response, expectedChallenge: c.challenge, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true }); }
    catch (e) { return fail(401, "VERIFICATION_FAILED", "The fingerprint could not be checked. Please try again."); }
    if (!v.verified || !v.registrationInfo) return fail(401, "VERIFICATION_FAILED", "The fingerprint could not be checked. Please try again.");
    const info = v.registrationInfo, rec = await load(me.email);
    const creds = (rec && rec.uid === me.uid ? rec.creds : []).filter(x => x.id !== info.credential.id);
    creds.push({ id: info.credential.id, publicKey: isoBase64URL.fromBuffer(info.credential.publicKey), counter: info.credential.counter,
      transports: info.credential.transports || [], deviceType: info.credentialDeviceType, rpID, device: deviceName(req), addedAt: Date.now() });
    await save(me.email, me.uid, creds.slice(-MAX_DEVICES));
    return [200, { verified: true, user: { id: me.uid, username: me.email }, credentialId: info.credential.id, devices: Math.min(creds.length, MAX_DEVICES), message: "Fingerprint login is on for this device." }];
  }

  if (route === "login/start") {
    const ip = req.headers.get("cf-connecting-ip") || "unknown", kIp = "ezfp:ip:" + ip;
    const n = Number(await env.OTP.get(kIp) || 0);
    if (n >= LOGIN_STARTS_PER_HOUR) return fail(429, "TOO_MANY", "Too many tries. Please log in with your password, or try again in an hour.");
    await env.OTP.put(kIp, String(n + 1), { expirationTtl: 3600 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username)) return fail(400, "INVALID_USERNAME", "Please enter the email you signed up with.");
    const rec = await load(username), creds = (rec ? rec.creds : []).filter(x => x.rpID === rpID);
    if (!creds.length) return fail(404, "CREDENTIAL_NOT_FOUND", "Fingerprint login is not set up for this email. Log in with your password, then turn it on in Profile.");
    const options = await generateAuthenticationOptions({ rpID, timeout: TIMEOUT, userVerification: "required", allowCredentials: creds.map(x => ({ id: x.id, transports: x.transports })) });
    const challengeId = await putChallenge("login", { challenge: options.challenge, uid: rec.uid, email: username, rpID, origin, at: Date.now() });
    return [200, { options, challengeId }];
  }

  if (route === "login/finish") {
    const c = await takeChallenge("login", body.challengeId);
    if (!c || c.email !== username || c.origin !== origin) return fail(400, "CHALLENGE_EXPIRED", "This took too long. Please try again.");
    const rec = await load(username);
    const cred = rec && rec.uid === c.uid ? rec.creds.find(x => x.id === body.response?.id && x.rpID === rpID) : null;
    if (!cred) return fail(401, "CREDENTIAL_MISMATCH", "This fingerprint is not set up for this account.");
    let v;
    try {
      v = await verifyAuthenticationResponse({ response: body.response, expectedChallenge: c.challenge, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true,
        credential: { id: cred.id, publicKey: isoBase64URL.toBuffer(cred.publicKey), counter: cred.counter, transports: cred.transports } });
    } catch (e) { return fail(401, "VERIFICATION_FAILED", "The fingerprint could not be checked. Please try again or use your password."); }
    if (!v.verified) return fail(401, "VERIFICATION_FAILED", "The fingerprint could not be checked. Please try again or use your password.");
    cred.counter = v.authenticationInfo.newCounter; cred.usedAt = Date.now();
    await save(username, rec.uid, rec.creds);
    return [200, { verified: true, user: { id: rec.uid, username }, credentialId: cred.id, token: await customToken(rec.uid, env, h), message: "Welcome back!" }];
  }

  if (route === "status" || route === "remove") {
    const me = await signedIn();
    if (!me) return fail(401, "SIGN_IN_REQUIRED", "Please log in again.");
    const rec = await load(me.email), mine = rec && rec.uid === me.uid ? rec.creds : [];
    if (route === "remove") { if (rec) await save(me.email, me.uid, []); return [200, { devices: [] }]; }
    return [200, { devices: mine.filter(x => x.rpID === rpID).map(x => ({ device: x.device || "Device", addedAt: x.addedAt || 0, usedAt: x.usedAt || 0 })) }];
  }
  return [404, { error: "not-found" }];
}

function deviceName(req) {
  const ua = req.headers.get("user-agent") || "";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iPhone / iPad" : /Mac OS X/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "Device";
  const br = /Edg\//.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "";
  return br ? `${os} · ${br}` : os;
}

// A Firebase custom token lets the website sign in to this account (signInWithCustomToken). Signed with the
// project's service account; the Auth emulator accepts unsigned tokens.
async function customToken(uid, env, h) {
  const now = Math.floor(Date.now() / 1000), aud = "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit";
  if (env.AUTH_EMULATOR_HOST) {
    const em = "firebase-auth-emulator@example.com";
    return h.b64url(enc.encode(JSON.stringify({ alg: "none", typ: "JWT" }))) + "." + h.b64url(enc.encode(JSON.stringify({ iss: em, sub: em, aud, iat: now, exp: now + 3600, uid }))) + ".";
  }
  const sa = h.serviceAccount(env);
  if (!sa.private_key || !sa.client_email) throw new Error("GOOGLE_SA secret is missing");
  const unsigned = h.b64url(enc.encode(JSON.stringify({ alg: "RS256", typ: "JWT" }))) + "." + h.b64url(enc.encode(JSON.stringify({ iss: sa.client_email, sub: sa.client_email, aud, iat: now, exp: now + 3600, uid })));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")), ch => ch.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  return unsigned + "." + h.b64url(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(unsigned)));
}
