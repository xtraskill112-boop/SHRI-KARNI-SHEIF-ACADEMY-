// Security tests for firestore.rules and storage.rules: each check is a real write by a signed-in (or signed-out) user against
// the emulator, through the same REST API the website's SDK uses. Run with the emulators up:
//   npx firebase emulators:start --project demo-skca     then     node tests/rules.mjs
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
const adminRequire = createRequire(new URL("../functions/package.json", import.meta.url)); // firebase-admin lives in functions/
const { initializeApp } = adminRequire("firebase-admin/app"), { getAuth } = adminRequire("firebase-admin/auth"), { getFirestore, FieldValue } = adminRequire("firebase-admin/firestore");
initializeApp({ projectId: "demo-skca" });
const db = getFirestore();
const DOCS = "http://127.0.0.1:8080/v1/projects/demo-skca/databases/(default)/documents";
let fails = 0; const check = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${n}${x ? "  — " + x : ""}`); if (!ok) fails++; };

const val = v => typeof v === "string" ? { stringValue: v } : Number.isInteger(v) ? { integerValue: String(v) } : typeof v === "number" ? { doubleValue: v } : typeof v === "boolean" ? { booleanValue: v }
  : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : v && typeof v === "object" ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x)])) } } : { nullValue: null };
const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
const commit = async (token, writes) => (await fetch(`${DOCS}:commit`, { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) },
  body: JSON.stringify({ writes: writes.map(([path, data]) => ({ update: { name: `projects/demo-skca/databases/(default)/documents/${path}`, fields: fields(data) } })) }) })).status;
const ok = s => s === 200, denied = s => s === 403;

const password = "secret-123";
async function student(tag) {
  const email = `${tag}${Date.now()}@example.com`;
  const u = await getAuth().createUser({ email, password });
  const r = await (await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true }) })).json();
  return { uid: u.uid, email, token: r.idToken };
}
await db.doc("plans/rt-monthly").set({ name: "Monthly", price: 999, months: 1, active: true });
await db.doc("courses/rt-mithai").set({ title: "Mithai", price: 1499, accessMonths: 6, published: true, lessons: [] });
await db.doc("settings/site").set({ otpOn: false }, { merge: true });
const s = await student("rt");
let n = 0;
const utr = () => String(100000000000 + Date.now() % 1e9 * 100 + (n++));
const pay = (extra = {}) => {
  const id = "rtpay" + Date.now() + (n++), u = extra.utr || utr();
  const d = { uid: s.uid, name: "Ravi", phone: "9876543210", email: s.email, kind: "plan", itemId: "rt-monthly", itemName: "Monthly plan", amount: 999, months: 1, method: "upi", utr: u, proof: "", status: "pending", createdAt: Date.now(), ...extra };
  for (const k of Object.keys(extra)) if (extra[k] === undefined) delete d[k];
  return [[`payments/${id}`, d], [`utrs/${u}`, { uid: s.uid, paymentId: id }]];
};

// Payments
check("An honest UPI payment for a plan is accepted", ok(await commit(s.token, pay())));
check("An honest UPI payment for a course is accepted", ok(await commit(s.token, pay({ kind: "course", itemId: "rt-mithai", itemName: "Mithai", amount: 1499, months: 6 }))));
check("Course payment asking for lifetime access (months 0) is refused", denied(await commit(s.token, pay({ kind: "course", itemId: "rt-mithai", itemName: "Mithai", amount: 1499, months: 0 }))));
check("Plan payment asking for more months than the plan is refused", denied(await commit(s.token, pay({ months: 12 }))));
check("Payment with a fake item name is refused", denied(await commit(s.token, pay({ itemName: "Six months plan" }))));
check("Payment with a lower price is refused", denied(await commit(s.token, pay({ amount: 1 }))));
check("Payment marked as already approved is refused", denied(await commit(s.token, pay({ status: "approved" }))));
check("Payment with extra fields is refused", denied(await commit(s.token, pay({ approvedBy: "admin" }))));
check("Payment with someone else's email is refused", denied(await commit(s.token, pay({ email: "owner@example.com" }))));
check("Payment screenshot pointing to another website is refused", denied(await commit(s.token, pay({ proof: "https://evil.example/track.png" }))));
check("Payment screenshot as a small image is accepted", ok(await commit(s.token, pay({ proof: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==" }))));
check("Payment for another student's account is refused", denied(await commit(s.token, pay({ uid: "someone-else" }))));
check("Payment for a plan that is switched off is refused", (await db.doc("plans/rt-monthly").update({ active: false }), denied(await commit(s.token, pay()))));
await db.doc("plans/rt-monthly").update({ active: true });
check("Payment without logging in is refused", denied(await commit(null, pay())));

// Profiles
const s2 = await student("rt2");
check("A new profile with the account's own email is accepted", ok(await commit(s2.token, [[`users/${s2.uid}`, { name: "Asha", phone: "9876543210", email: s2.email, city: "", createdAt: Date.now(), seenAt: 0 }]])));
const s3 = await student("rt3");
check("A new profile with a different email is refused", denied(await commit(s3.token, [[`users/${s3.uid}`, { name: "Asha", phone: "9876543210", email: "owner@example.com", city: "", createdAt: Date.now(), seenAt: 0 }]])));
check("A student cannot write another student's profile", denied(await commit(s3.token, [[`users/${s2.uid}`, { name: "X", phone: "1", email: s3.email, city: "", createdAt: 1, seenAt: 0 }]])));
check("A student cannot give themselves course access", denied(await commit(s.token, [[`access/${s.uid}`, { allUntil: 4102444800000 }]])));
check("A student cannot make an announcement to everyone", denied(await commit(s.token, [["notifications/rt-x", { to: "all", title: "Hi", body: "x", createdAt: 1 }]])));
check("A student cannot change the website settings", denied(await commit(s.token, [["settings/site", { name: "Hacked" }]])));

// Enquiries (no login needed)
check("A normal call-back enquiry is accepted", ok(await commit(null, [["enquiries/rt-ok" + Date.now(), { name: "Kavita", phone: "9876543210", msg: "Mithai", createdAt: Date.now(), status: "new" }]])));
check("An enquiry with letters in the phone number is refused", denied(await commit(null, [["enquiries/rt-bad" + Date.now(), { name: "Kavita", phone: "<script>", msg: "", createdAt: Date.now(), status: "new" }]])));
check("An enquiry marked as already contacted is refused", denied(await commit(null, [["enquiries/rt-st" + Date.now(), { name: "Kavita", phone: "9876543210", msg: "", createdAt: Date.now(), status: "contacted" }]])));
check("An enquiry with an extra field (e.g. a fake 'AI call placed') is refused", denied(await commit(null, [["enquiries/rt-ac" + Date.now(), { name: "Kavita", phone: "9876543210", msg: "", createdAt: Date.now(), status: "new", autoCall: "placed" }]])));

// Progress
check("A student can save their own lesson progress", ok(await commit(s.token, [[`progress/${s.uid}`, { done: { c1: { l1: Date.now() } }, last: { cid: "c1", lid: "l1", at: Date.now() } }]])));
check("Progress with other data is refused", denied(await commit(s.token, [[`progress/${s.uid}`, { done: {}, junk: "x".repeat(1000) }]])));
check("A student cannot write another student's progress", denied(await commit(s.token, [[`progress/${s2.uid}`, { done: {} }]])));

// Server-only data
check("Nobody can read stored fingerprint keys from the website", (await fetch(`${DOCS}/fingerprints`, { headers: { authorization: "Bearer " + s.token } })).status === 403);
check("Students cannot read the staff list", (await fetch(`${DOCS}/staff`, { headers: { authorization: "Bearer " + s.token } })).status === 403);
check("Students cannot read other students' payments", (await fetch(`${DOCS}/payments`, { headers: { authorization: "Bearer " + s.token } })).status === 403);

// File uploads (Cloud Storage): payment screenshots
const upload = async (token, path, type) => (await fetch(`http://127.0.0.1:9199/v0/b/demo-skca.appspot.com/o?name=${encodeURIComponent(path)}`, { method: "POST", headers: { "content-type": type, authorization: "Firebase " + token }, body: type === "image/svg+xml" ? '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>' : new Uint8Array([0xff, 0xd8, 0xff, 0xd9]) })).status;
check("A student can upload a JPEG payment screenshot", ok(await upload(s.token, `proofs/${s.uid}/rt.jpg`, "image/jpeg")));
check("An SVG (can hold script) is refused as a payment screenshot", denied(await upload(s.token, `proofs/${s.uid}/rt.svg`, "image/svg+xml")));
check("A student cannot upload into another student's folder", denied(await upload(s.token, `proofs/${s2.uid}/rt.jpg`, "image/jpeg")));
check("A student cannot upload website images", denied(await upload(s.token, "public/rt.jpg", "image/jpeg")));

await Promise.all(["plans/rt-monthly", "courses/rt-mithai"].map(p => db.doc(p).delete()));
console.log(fails ? `\n${fails} failed` : "\nAll database and file-upload rule checks passed"); process.exit(fails ? 1 : 0);
