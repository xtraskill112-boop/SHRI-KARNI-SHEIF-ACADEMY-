// End-to-end check on the Firebase emulators:  npm test
// Admin login → starter content → student signs up → pays online (mock Razorpay) → watches → UPI payment → admin approves,
// plus security checks that a student can't read paid videos or give themselves access.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const BASE = "http://127.0.0.1:5050";
const SHOTS = process.env.SHOTS || "test-results";
mkdirSync(SHOTS, { recursive: true });
const env = { ...process.env, FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099", FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080", FIREBASE_PROJECT_ID: "demo-skca", ADMIN_USERNAME: "Omkarshing94", ADMIN_PASSWORD: process.env.TEST_ADMIN_PASSWORD || "test-pass-123" };
execFileSync("node", ["scripts/create-admin.mjs"], { env, stdio: "inherit" });

const results = [];
const check = (name, ok, extra = "") => { results.push({ name, ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`); };
const browser = await chromium.launch();
const errors = [];
const pages = [];
const newPage = async (vp = { width: 1360, height: 900 }) => {
  const ctx = await browser.newContext({ viewport: vp });
  const p = await ctx.newPage();
  pages.push(p);
  p.on("pageerror", e => errors.push(e.message));
  // Anything the Content-Security-Policy blocks counts as an error, so a too-strict policy can't slip through.
  await p.addInitScript(() => document.addEventListener("securitypolicyviolation", e => console.error(`CSP blocked ${e.blockedURI} (${e.violatedDirective})`)));
  p.on("console", m => { if (m.type() === "error" && !/favicon|Failed to load resource|permission|PERMISSION_DENIED|net::ERR/i.test(m.text())) errors.push(m.text()); });
  return p;
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const confirmModal = async p => { await p.waitForSelector(".modal [data-m='1']"); await p.click(".modal [data-m='1']"); };

try {
  /* ---- admin ---- */
  const a = await newPage();
  await a.goto(BASE + "/#/admin");
  await a.waitForSelector('[data-form="admin-login"]');
  await a.fill("#ad-user", "Omkarshing94");
  await a.fill("#ad-pass", env.ADMIN_PASSWORD);
  await a.click('[data-form="admin-login"] [type=submit]');
  await a.waitForSelector(".admin-nav", { timeout: 15000 });
  check("Admin logs in with username", true);
  await a.click('[data-action="starter"]');
  await confirmModal(a);
  await a.waitForFunction(() => document.querySelectorAll(".hbar").length >= 6, null, { timeout: 15000 });
  check("Starter content loads", true);
  await a.goto(BASE + "/#/admin/website");
  await a.waitForSelector('[data-form="pay"]');
  await a.fill("#ws-upi", "shrikarni@okaxis");
  await a.click('[data-form="pay"] [type=submit]');
  await wait(800);
  await a.goto(BASE + "/#/admin/course/rajasthani");
  await a.waitForSelector('[data-toggle-lesson="rajasthani/l2"]', { timeout: 15000 });
  await a.waitForFunction(() => !document.querySelector(".lesson-ed + .boot, .panel .boot"));
  await a.click('[data-toggle-lesson="rajasthani/l2"] summary');
  await a.fill("#le-v-l2", "https://youtu.be/dQw4w9WgXcQ");
  await a.click('[data-form="lesson"][data-lid="l2"] [type=submit]');
  const saved = await a.waitForFunction(() => document.querySelector("#toast").textContent.includes("Lesson saved"), null, { timeout: 15000 }).then(() => true, () => false);
  check("Admin saves a lesson video link", saved);
  await a.screenshot({ path: `${SHOTS}/admin-course.png` });

  /* ---- student 1: online payment ---- */
  const s = await newPage();
  await s.goto(BASE + "/#/");
  await s.waitForSelector(".course-item", { timeout: 15000 });
  await wait(800);
  await s.screenshot({ path: `${SHOTS}/home.png` });
  check("Home shows courses", (await s.$$(".feature-course, .course-item")).length === 6);
  const ph = await newPage({ width: 390, height: 844 });
  await ph.goto(BASE + "/#/"); await ph.waitForSelector(".course-item"); await wait(600);
  await ph.screenshot({ path: `${SHOTS}/home-phone.png` });
  await s.evaluate(() => document.getElementById("courses").scrollIntoView({ behavior: "instant" })); await wait(300);
  await s.screenshot({ path: `${SHOTS}/home-courses.png` });
  await s.goto(BASE + "/#/course/rajasthani");
  await s.waitForSelector(".course-head"); await wait(500);
  await s.screenshot({ path: `${SHOTS}/course.png` });
  check("Sample course is labelled as sample", ((await s.textContent(".sample-note").catch(() => "")) || "").toLowerCase().includes("sample"));
  check("Paid lesson is locked for visitors", (await s.$$(".lesson .lock")).length === 6);
  await s.goto(BASE + "/#/learn/rajasthani/l1");
  await s.waitForSelector("#notes-slot .recipe, .vplayer .no-video", { timeout: 15000 });
  check("Free lesson opens without login", !!(await s.$(".vplayer")));
  await s.goto(BASE + "/#/checkout/plan/six");
  await s.waitForSelector('[data-form="login"]');
  await s.click('.auth-card a[href^="#/register"]');
  await s.waitForSelector('[data-form="register"]');
  await s.fill("#rg-name", "Priya Sharma"); await s.fill("#rg-phone", "9876500001"); await s.fill("#rg-city", "Bikaner");
  await s.fill("#rg-email", "priya@example.com"); await s.fill("#rg-pass", "secret123");
  await s.click('[data-form="register"] [type=submit]');
  await s.waitForSelector('[data-action="pay-online"]', { timeout: 20000 });
  check("Register returns to checkout", true);
  await s.screenshot({ path: `${SHOTS}/checkout.png` });
  await s.click('[data-action="pay-online"]');
  await s.waitForSelector(".success", { timeout: 30000 });
  check("Online payment (mock Razorpay) succeeds", (await s.textContent(".success h1")).includes("Payment received"));
  await s.goto(BASE + "/#/learn/rajasthani/l2");
  await s.waitForSelector(".vplayer iframe", { timeout: 15000 });
  await s.screenshot({ path: `${SHOTS}/learn.png` });
  check("Paid video opens after payment", (await s.getAttribute(".vplayer iframe", "src")).includes("youtube-nocookie.com/embed/dQw4w9WgXcQ"));
  check("Recipe card shows", !!(await s.$("#notes-slot .recipe")));
  await s.click('[data-action="done"]');
  await wait(1500);
  // finish the course to get a certificate
  await s.evaluate(async () => {
    const { db, F } = await import("/js/fb.js"); const { S } = await import("/js/data.js");
    const done = {}; ["l1","l2","l3","l4","l5","l6","l7"].forEach(l => done[l] = Date.now());
    await F.setDoc(F.doc(db, "progress", S.user.uid), { done: { rajasthani: done } }, { merge: true });
  });
  await s.goto(BASE + "/#/dashboard");
  await s.waitForSelector(".pass");
  await wait(800);
  await s.screenshot({ path: `${SHOTS}/dashboard.png` });
  check("Dashboard shows certificate", !!(await s.$('a[href="#/certificate/rajasthani"]')));
  await s.goto(BASE + "/#/certificate/rajasthani");
  await s.waitForSelector(".cert .name");
  check("Certificate has student name", (await s.textContent(".cert .name")).includes("Priya Sharma"));
  await s.screenshot({ path: `${SHOTS}/certificate.png` });

  /* ---- student 2: UPI payment + security ---- */
  const t = await newPage({ width: 390, height: 844 });
  await t.goto(BASE + "/#/register?next=checkout%2Fplan%2Fmonthly");
  await t.waitForSelector('[data-form="register"]');
  await t.fill("#rg-name", "Rahul Agarwal"); await t.fill("#rg-phone", "9876500002"); await t.fill("#rg-email", "rahul@example.com"); await t.fill("#rg-pass", "secret123");
  await t.click('[data-form="register"] [type=submit]');
  await t.waitForSelector('[data-form="upi"]', { timeout: 20000 });
  const sec = await t.evaluate(async () => {
    const { db, F } = await import("/js/fb.js"); const { S } = await import("/js/data.js");
    const out = {};
    const tryIt = async (k, fn) => { try { await fn(); out[k] = "allowed"; } catch (e) { out[k] = e.code || e.message; } };
    await tryIt("readPaidVideo", () => F.getDoc(F.doc(db, "lessonContent", "rajasthani__l2")));
    await tryIt("readFreeVideo", () => F.getDoc(F.doc(db, "lessonContent", "rajasthani__l1")));
    await tryIt("giveSelfAccess", () => F.setDoc(F.doc(db, "access", S.user.uid), { allUntil: Date.now() + 9e10 }));
    await tryIt("readOtherUsers", () => F.getDocs(F.collection(db, "users")));
    await tryIt("cheapPayment", async () => { const b = F.writeBatch(db); const r = F.doc(F.collection(db, "payments")); b.set(r, { uid: S.user.uid, kind: "plan", itemId: "monthly", itemName: "x", amount: 1, months: 1, method: "upi", utr: "111111111111", status: "pending", createdAt: Date.now() }); b.set(F.doc(db, "utrs", "111111111111"), { uid: S.user.uid, paymentId: r.id }); await b.commit(); });
    await tryIt("selfApprove", async () => { const b = F.writeBatch(db); const r = F.doc(F.collection(db, "payments")); b.set(r, { uid: S.user.uid, kind: "plan", itemId: "monthly", itemName: "x", amount: 999, months: 1, method: "upi", utr: "222222222222", status: "approved", createdAt: Date.now() }); b.set(F.doc(db, "utrs", "222222222222"), { uid: S.user.uid, paymentId: r.id }); await b.commit(); });
    return out;
  });
  check("Student can't read a paid video", sec.readPaidVideo === "permission-denied");
  check("Student can read a free video", sec.readFreeVideo === "allowed");
  check("Student can't give themselves access", sec.giveSelfAccess === "permission-denied");
  check("Student can't list other students", sec.readOtherUsers === "permission-denied");
  check("Student can't submit a wrong amount", sec.cheapPayment === "permission-denied");
  check("Student can't approve their own payment", sec.selfApprove === "permission-denied");
  await t.fill("#co-utr", "416398201745");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAACgAAAAoCAIAAAADnC86AAAAMElEQVR4nO3NQQkAAAgEsOthOWMbxxKCn8H+y1S/iFgsFovFYrFYLBaLxWKxWHxnAWXkRzmRoeq0AAAAAElFTkSuQmCC", "base64");
  await t.setInputFiles("#co-proof", { name: "paid.png", mimeType: "image/png", buffer: png });
  await t.screenshot({ path: `${SHOTS}/checkout-upi-phone.png`, fullPage: false });
  await t.click('[data-form="upi"] [type=submit]');
  await t.waitForSelector(".success", { timeout: 20000 });
  check("UPI payment submitted for approval", (await t.textContent(".success")).includes("416398201745"));
  const dup = await t.evaluate(async () => {
    const { submitUpiPayment } = await import("/js/data.js");
    try { await submitUpiPayment({ kind: "plan", itemId: "monthly", utr: "416398201745" }); return "allowed"; } catch (e) { return "blocked"; }
  });
  check("Same UTR can't be used twice", dup === "blocked");
  const overflow = await t.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check("No sideways scroll on phone checkout", overflow <= 0, String(overflow));

  /* ---- admin approves ---- */
  await a.goto(BASE + "/#/admin/payments");
  await a.waitForSelector('[data-action="approve"]', { timeout: 15000 });
  await a.screenshot({ path: `${SHOTS}/admin-payments.png` });
  check("Payment screenshot reaches the admin (free plan, no Storage)", ((await a.getAttribute("img.proof", "src").catch(() => "")) || "").startsWith("data:image/jpeg"));
  await a.click('[data-action="approve"]');
  check("Admin approves UPI payment", await a.waitForFunction(() => document.querySelector("#toast").textContent.includes("Approved"), null, { timeout: 15000 }).then(() => true, () => false));
  await t.goto(BASE + "/#/learn/rajasthani/l2");
  await t.waitForSelector(".vplayer iframe", { timeout: 15000 });
  check("Approved student can watch paid video", true);
  await t.goto(BASE + "/#/notifications");
  await t.waitForSelector(".note");
  check("Student gets a notification", (await t.textContent(".note-list")).includes("Payment confirmed"));
  await a.goto(BASE + "/#/admin/dash");
  await a.waitForSelector(".kpis");
  await wait(800);
  await a.screenshot({ path: `${SHOTS}/admin-dash.png` });
  for (const tab of ["students", "plans", "reports", "enquiries", "notify", "website", "staff"]) {
    await a.goto(BASE + "/#/admin/" + tab); await a.waitForSelector(".admin-top"); 
  }
  check("Every admin page opens", true);
  await a.goto(BASE + "/#/admin/students");
  await a.click('a[href^="#/admin/student/"]');
  await a.waitForSelector('[data-form="grant"]');
  check("Student detail opens", true);
  // wrong password is refused
  const w = await newPage();
  await w.goto(BASE + "/#/admin");
  await w.waitForSelector("#ad-user");
  await w.fill("#ad-user", "Omkarshing94"); await w.fill("#ad-pass", "wrong-password");
  await w.click('[data-form="admin-login"] [type=submit]');
  await w.waitForSelector('[data-err]:not([hidden])');
  check("Wrong admin password is refused", (await w.textContent("[data-err]")).includes("Wrong"));
  // a student can't open the admin panel
  await s.goto(BASE + "/#/admin/payments");
  await s.waitForSelector('[data-form="admin-login"]');
  check("Student sees admin login, not the panel", !(await s.$(".admin-nav")));
} catch (e) {
  check("Run finished without crashing", false, e.message.split("\n").slice(0, 12).join("\n    "));
  for (const [i, p] of pages.entries()) await p.screenshot({ path: `${SHOTS}/crash-page${i + 1}.png` }).catch(() => {}); // what each page showed when it stopped
}
check("No JavaScript errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
