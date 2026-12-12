// End-to-end test of fingerprint login (ez-fingerprint + the Cloudflare Worker), with Chromium's virtual
// fingerprint sensor (WebAuthn virtual authenticator). Needs the Firebase emulators and the worker:
//   npx firebase emulators:start --project demo-skca     and     npm run dev --prefix otp-worker
// Run: node tests/fingerprint.mjs
// WebAuthn does not accept an IP address as the site, so this test opens the site as http://localhost:5050.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
const adminRequire = createRequire(new URL("../functions/package.json", import.meta.url)); // firebase-admin lives in functions/
const { initializeApp } = adminRequire("firebase-admin/app"), { getAuth } = adminRequire("firebase-admin/auth"), { getFirestore, FieldValue } = adminRequire("firebase-admin/firestore");
initializeApp({ projectId: "demo-skca" });
const db = getFirestore();
const BASE = "http://localhost:5050", W = "http://127.0.0.1:8787/fingerprint";
let fails = 0; const check = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${n}${x ? "  — " + x : ""}`); if (!ok) fails++; };
const wait = ms => new Promise(r => setTimeout(r, ms));

await db.doc("settings/site").set({ otpUrl: "http://127.0.0.1:8787", otpOn: false }, { merge: true });
const email = `fp${Date.now()}@example.com`, password = "secret-123";
const user = await getAuth().createUser({ email, password, displayName: "Neha Sharma" });
await db.doc("users/" + user.uid).set({ name: "Neha Sharma", phone: "9876543210", email, city: "", createdAt: Date.now(), seenAt: 0 });
const other = await getAuth().createUser({ email: "other" + email, password });
const idToken = async (em) => (await (await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: em, password, returnSecureToken: true }) })).json()).idToken;
const post = (path, body, token) => fetch(W + path, { method: "POST", headers: { origin: BASE, "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) }, body: JSON.stringify(body || {}) });

const b = await chromium.launch();
const errs = [];
async function phone(withSensor = true) {
  const ctx = await b.newContext({ viewport: { width: 412, height: 860 } });
  const p = await ctx.newPage();
  p.on("pageerror", e => errs.push(e.message));
  p.on("console", m => { if (/^CSP blocked/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(() => document.addEventListener("securitypolicyviolation", e => console.error(`CSP blocked ${e.blockedURI} (${e.violatedDirective})`)));
  if (withSensor) {
    const cdp = await ctx.newCDPSession(p);
    await cdp.send("WebAuthn.enable");
    await cdp.send("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  }
  return p;
}
const toastText = p => p.textContent("#toast").catch(() => "");

// 1. A phone with a fingerprint sensor: the login page offers it, but nothing is set up yet
const p = await phone();
await p.goto(BASE + "/#/login"); await p.waitForSelector("#li-email", { timeout: 20000 });
await p.waitForSelector('[data-action="fp-login"]:not([hidden])', { timeout: 10000 }).catch(() => {});
check("Login page shows 'Log in with fingerprint' on a phone with a sensor", await p.isVisible('[data-action="fp-login"]'));
await p.fill("#li-email", email); await p.click('[data-action="fp-login"]');
await p.waitForFunction(() => /not set up/i.test(document.querySelector('[data-form="login"] [data-err]')?.textContent || ""), null, { timeout: 10000 }).catch(() => {});
check("Before turning it on, the student is told to set it up in Profile", /not set up for this email/i.test(await p.textContent('[data-form="login"] [data-err]')));

// 2. Log in with the password, turn it on in Profile
await p.fill("#li-pass", password); await p.click('[data-form="login"] [type=submit]');
await p.waitForURL(/#\/dashboard/, { timeout: 15000 });
await p.goto(BASE + "/#/profile"); await p.waitForSelector('#fp-card [data-action="fp-on"]', { timeout: 15000 });
check("Profile shows the fingerprint card, switched off", /Off/.test(await p.textContent("#fp-card")));
await p.click('[data-action="fp-on"]');
await p.waitForFunction(() => /On for 1 device/.test(document.getElementById("fp-card")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
check("Turning it on uses the fingerprint and saves this device", /On for 1 device/.test(await p.textContent("#fp-card")), (await p.textContent("#fp-card")).replace(/\s+/g, " ").slice(0, 160));
check("The student is told how to use it next time", /Log in with fingerprint/.test(await toastText(p)));
check("This phone is shown as set up, without a second 'add' button", /This device is set up/.test(await p.textContent("#fp-card")) && !(await p.isVisible('[data-action="fp-on"]')));
await p.locator("#fp-card").scrollIntoViewIfNeeded();
await p.screenshot({ path: "test-results/fp-profile.png" });
const fdoc = (await db.collection("fingerprints").get()).docs.find(d => d.data().uid === user.uid)?.data();
check("Only the device's public key is stored, not the email as the document id", !!fdoc && fdoc.email === email && /publicKey/.test(fdoc.creds) && !(await db.collection("fingerprints").doc(email).get()).exists);

// 3. Log out, then log in with the fingerprint only
await p.evaluate(async () => { const m = await import("/js/data.js"); await m.logout(); });
await p.goto(BASE + "/#/login"); await p.waitForSelector('[data-action="fp-login"]:not([hidden])', { timeout: 15000 });
check("The email is remembered on this phone", (await p.inputValue("#li-email")) === email);
await p.waitForTimeout(4000); await p.locator('[data-action="fp-login"]').scrollIntoViewIfNeeded();
await p.screenshot({ path: "test-results/fp-login.png" });
await p.click('[data-action="fp-login"]');
await p.waitForURL(/#\/dashboard/, { timeout: 15000 }).catch(() => {});
const who = await p.evaluate(async () => (await import("/js/fb.js")).auth.currentUser?.email);
check("Fingerprint alone logs the student in to the right account", /#\/dashboard/.test(p.url()) && who === email, `${p.url()} ${who}`);

// 4. Safety checks on the server
const tok = await idToken(email), tokOther = await idToken("other" + email);
check("Cannot add a fingerprint without logging in", (await post("/register/start", { username: email })).status === 401);
check("Cannot add a fingerprint to someone else's email", (await post("/register/start", { username: email }, tokOther)).status === 400);
const ls = await (await post("/login/start", { username: email })).json();
check("Login needs a real fingerprint signature (a made-up one is refused)", (await post("/login/finish", { username: email, challengeId: ls.challengeId, response: { id: "AAAA", rawId: "AAAA", type: "public-key", response: {} } })).status === 401);
check("A used or unknown challenge is refused", (await post("/login/finish", { username: email, challengeId: ls.challengeId, response: { id: "x" } })).status === 400);
check("Another account has no fingerprint devices", ((await (await post("/status", {}, tokOther)).json()).devices || []).length === 0);
const st = await (await post("/status", {}, tok)).json();
check("The student's own device list is available", st.devices?.length === 1 && /Linux|Android|Device/.test(st.devices[0].device), JSON.stringify(st));
const peek = await p.evaluate(async () => { const { db } = await import("/js/fb.js"); const { F } = await import("/js/fb.js"); try { await F.getDocs(F.collection(db, "fingerprints")); return "read"; } catch (e) { return e.code; } });
check("The website itself cannot read the stored keys", peek === "permission-denied", peek);
const a = await getAuth().createUser({ email: "adm" + email, password }); await getAuth().setCustomUserClaims(a.uid, { admin: true });
check("Admin accounts cannot use fingerprint login", (await post("/register/start", { username: "adm" + email }, await idToken("adm" + email))).status === 403);

// 5. A computer without a sensor does not show the button
const pc = await phone(false);
await pc.goto(BASE + "/#/login"); await pc.waitForSelector("#li-email", { timeout: 20000 }); await wait(1500);
check("No fingerprint button on a device without a sensor", !(await pc.isVisible('[data-action="fp-login"]')));

// 6. Turn it off
await p.goto(BASE + "/#/profile"); await p.waitForSelector('[data-action="fp-off"]', { timeout: 15000 });
await p.click('[data-action="fp-off"]');
await p.waitForFunction(() => /Off/.test(document.getElementById("fp-card")?.textContent || ""), null, { timeout: 10000 }).catch(() => {});
check("Turning it off removes every device", /Off/.test(await p.textContent("#fp-card")) && ((await (await post("/status", {}, tok)).json()).devices || []).length === 0);
const after = await post("/login/start", { username: email });
check("After turning it off, fingerprint login is refused", after.status === 404);

check("No JavaScript errors", errs.length === 0, errs.join(" | "));
await b.close();
await db.doc("settings/site").set({ otpUrl: FieldValue.delete(), otpOn: FieldValue.delete() }, { merge: true });
console.log(fails ? `\n${fails} failed` : "\nAll fingerprint checks passed"); process.exit(fails ? 1 : 0);
