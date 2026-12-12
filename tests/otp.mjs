// End-to-end test of email OTP: Firebase emulators + the OTP worker running locally (wrangler dev, MAIL_MODE=log).
// Run: emulators on (npm run emulators), then `npm run dev --prefix otp-worker`, then `node tests/otp.mjs`.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
const adminRequire = createRequire(new URL("../functions/package.json", import.meta.url)); // firebase-admin lives in functions/
const { initializeApp } = adminRequire("firebase-admin/app"), { getAuth } = adminRequire("firebase-admin/auth"), { getFirestore, FieldValue } = adminRequire("firebase-admin/firestore");
initializeApp({ projectId: "demo-skca" });
const db = getFirestore();

const BASE = "http://127.0.0.1:5050", OTP = "http://127.0.0.1:8787", SHOTS = process.env.SHOTS || "test-results";
let fails = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`); if (!ok) fails++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const lastCode = async uid => (await (await fetch(`${OTP}/__test/last?uid=${uid}`)).json()).code;

await db.doc("settings/site").set({ otpUrl: OTP, otpOn: true, upi: "8949655094@ybl" }, { merge: true });
await db.doc("plans/monthly").set({ name: "Monthly", price: 999, months: 1, active: true, features: ["All courses"], order: 0 }, { merge: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
const page = await ctx.newPage();
const errors = []; page.on("pageerror", e => errors.push(e.message));
const email = `otp${Date.now()}@example.com`;

await page.goto(`${BASE}/#/register?next=checkout%2Fplan%2Fmonthly`);
await page.waitForSelector('[data-form="register"]');
await page.fill("#rg-name", "Neha Verma"); await page.fill("#rg-phone", "9876500009"); await page.fill("#rg-email", email); await page.fill("#rg-pass", "secret123");
await page.click('[data-form="register"] [type=submit]');
await page.waitForSelector(".otp-box", { timeout: 15000 });
check("After sign-up the student is asked to verify the email", page.url().includes("#/verify-email"));
const uid = (await getAuth().getUserByEmail(email)).uid;
await wait(1500);
const code = await lastCode(uid);
check("A 6-digit code was generated on the server", /^\d{6}$/.test(code || ""), code);
await page.screenshot({ path: `${SHOTS}/otp-page.png` });

// Unverified students can't submit a payment, even by calling the database directly.
const denied = await page.evaluate(async () => {
  const d = await import("/js/data.js");
  try { await d.submitUpiPayment({ kind: "plan", itemId: "monthly", utr: "555566667777", proof: null }); return "allowed"; } catch (e) { return e.code || e.message; }
});
check("Database refuses a payment from an unverified email", denied !== "allowed" && /already used|permission/i.test(denied), denied);

await page.goto(`${BASE}/#/checkout/plan/monthly`); await wait(1200);
check("Checkout sends unverified students to the code page", page.url().includes("#/verify-email"));
await page.waitForSelector(".otp-box");

// Resend straight away is limited to once a minute
const resend = await page.textContent("#otp-resend");
check("Resend is on a 1-minute timer", /resend in/i.test(resend || ""), resend);

// Wrong code
const wrong = code === "123456" ? "654321" : "123456";
const paste = c => page.evaluate(c => { const dt = new DataTransfer(); dt.setData("text", c); document.getElementById("otp-0").dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true })); }, c);
await paste(wrong); await wait(1500);
const msg = await page.textContent("[data-err]");
check("A wrong code is rejected with tries left", /not right.*4 tries left/i.test(msg || ""), msg);

// Paste the right code
await page.type("#otp-0", code.slice(0, 3)); await page.type("#otp-3", code.slice(3)); // typing digit by digit
await page.waitForSelector('[data-form="upi"]', { timeout: 15000 });
check("The right code verifies and returns to checkout", page.url().includes("#/checkout/plan/monthly"));
check("Firebase Auth marks the email verified", (await getAuth().getUser(uid)).emailVerified === true);
await wait(800);
check("Student record shows the email as verified", (await db.doc(`users/${uid}`).get()).data().emailVerified === true);

await page.fill("#co-utr", String(Date.now()).slice(-12).padStart(12, "4"));
await page.click('[data-form="upi"] [type=submit]');
await page.waitForSelector(".success", { timeout: 20000 });
check("Verified student can submit the UPI payment", /Payment details sent/i.test(await page.textContent(".success h1")));

// Worker rejects requests without a valid sign-in, and from other websites
const r1 = await fetch(`${OTP}/send`, { method: "POST", headers: { origin: BASE } });
check("OTP server refuses requests without sign-in", r1.status === 401);
const r2 = await fetch(`${OTP}/send`, { method: "POST", headers: { origin: "https://evil.example" } });
check("OTP server refuses other websites", r2.status === 403);

// Phone layout
const ph = await browser.newContext({ viewport: { width: 375, height: 760 }, deviceScaleFactor: 1 });
const p2 = await ph.newPage();
await p2.goto(`${BASE}/#/register`); await p2.waitForSelector('[data-form="register"]');
await p2.fill("#rg-name", "Amit"); await p2.fill("#rg-phone", "9876500010"); await p2.fill("#rg-email", `p${Date.now()}@example.com`); await p2.fill("#rg-pass", "secret123");
await p2.click('[data-form="register"] [type=submit]'); await p2.waitForSelector(".otp-box"); await wait(1200);
check("No sideways scroll on phone", (await p2.evaluate(() => document.documentElement.scrollWidth - innerWidth)) === 0);
await p2.screenshot({ path: `${SHOTS}/otp-phone.png` });

check("No JavaScript errors", errors.length === 0, errors.join(" | "));
await browser.close();
await db.doc("settings/site").set({ otpUrl: FieldValue.delete(), otpOn: FieldValue.delete() }, { merge: true });
console.log(fails ? `\n${fails} check(s) failed` : "\nAll OTP checks passed");
process.exit(fails ? 1 : 0);
