// End-to-end test of the automatic call-back: Firebase emulators + the worker (npm run dev --prefix otp-worker)
// + a mock OmniDimension API on :8799 that records each dispatch. Run: node tests/callback.mjs
import { createRequire } from "node:module";
import http from "node:http";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
const adminRequire = createRequire(new URL("../functions/package.json", import.meta.url)); // firebase-admin lives in functions/
const { initializeApp } = adminRequire("firebase-admin/app"), { getAuth } = adminRequire("firebase-admin/auth"), { getFirestore, FieldValue } = adminRequire("firebase-admin/firestore");
initializeApp({ projectId: "demo-skca" });
const db = getFirestore();
const BASE = "http://127.0.0.1:5050", SHOTS = process.env.SHOTS || "test-results";
let fails = 0; const check = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${n}${x ? "  — " + x : ""}`); if (!ok) fails++; };
const wait = ms => new Promise(r => setTimeout(r, ms));

const calls = [];
let failDispatch = false; // set to make the mock refuse calls the way a wrong API key does
const agents = []; // the mock account starts with no agents: the worker must create the call-back agent itself
const logs = []; // call results the mock call log returns (the test adds them as if the calls had ended)
let reqN = 777;
const mock = http.createServer((req, res) => { let b = ""; req.on("data", d => b += d).on("end", () => {
  const call = { url: req.url, method: req.method, auth: req.headers.authorization, body: JSON.parse(b || "{}") }; calls.push(call); res.setHeader("content-type", "application/json");
  if (req.url.startsWith("/agents?")) return res.end(JSON.stringify({ bots: agents, total_records: agents.length }));
  if (req.url === "/agents/create") { const a = { id: 5150 + agents.length, name: call.body.name }; agents.push(a); return res.end(JSON.stringify({ ...a, status: "Completed" })); }
  if (req.url.startsWith("/calls/logs")) { const to = new URL(req.url, "http://x").searchParams.get("to_number"); return res.end(JSON.stringify({ call_log_data: logs.filter(l => l.to_number === to) })); }
  if (failDispatch) { res.statusCode = 401; return res.end(JSON.stringify({ message: "Invalid API key" })); }
  res.end(JSON.stringify({ success: true, requestId: reqN++, status: "dispatched" }));
}); }).listen(8799);

await db.doc("settings/site").set({ otpUrl: "http://127.0.0.1:8787", callbackReady: true, callbackOn: true, phone: "08949655094" }, { merge: true });
await db.doc("plans/monthly").set({ name: "Monthly", price: 999, months: 1, active: true, order: 0 }, { merge: true });

const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
p.on("console", m => { if (/^CSP blocked/.test(m.text())) errs.push(m.text()); });
await p.addInitScript(() => document.addEventListener("securitypolicyviolation", e => console.error(`CSP blocked ${e.blockedURI} (${e.violatedDirective})`)));
await p.goto(BASE + "/#/"); await p.waitForSelector("#eq-name", { timeout: 15000 }); await wait(1200);
check("Form offers a call within a minute", /Get a call in 1 minute/.test(await p.textContent("#enq-title")) && /AI call assistant/.test(await p.textContent(".consent")));
const phone = "9" + String(Date.now()).slice(-9);
await p.fill("#eq-name", "Kavita Joshi"); await p.fill("#eq-phone", phone); await p.fill("#eq-msg", "Mithai course chahiye");
await p.click('[data-form="enquiry"] [type=submit]');
await p.waitForFunction(() => /within a minute|already|academy will call/i.test(document.querySelector('[data-form="enquiry"] [data-err]')?.textContent || ""), null, { timeout: 15000 });
const msg = await p.textContent('[data-form="enquiry"] [data-err]');
check("Visitor is told the call is coming", /within a minute/i.test(msg), msg);
await wait(500);
const c = calls.at(-1), made = calls.find(x => x.url === "/agents/create");
check("Call-back agent is created in the API key's own account", agents.length === 1 && made?.body.call_type === "Outgoing" && made?.body.context_breakdown.length === 6 && made?.body.languages.includes("Hindi") && made?.auth === "Bearer test-key", JSON.stringify(agents));
check("OmniDimension dispatch was requested", !!c && c.url === "/calls/dispatch");
check("Call goes to the visitor's number with the new agent and key", c?.body.to_number === "+91" + phone && c?.body.agent_id === 5150 && c?.auth === "Bearer test-key", JSON.stringify(c?.body).slice(0, 120));
check("Agent gets the visitor's name, interest and live fees", c?.body.call_context.customer_name === "Kavita Joshi" && /Mithai/.test(c?.body.call_context.interest) && /Rs 999/.test(c?.body.call_context.plans), JSON.stringify(c?.body.call_context).slice(0, 160));
const enq = (await db.collection("enquiries").where("phone", "==", phone).get()).docs[0];
check("Enquiry is marked 'AI call placed' for the admin", enq?.data().autoCall === "placed");

// Same number again within 6 hours → no second call
const before = calls.length;
await p.fill("#eq-name", "Kavita Joshi"); await p.fill("#eq-phone", phone); await p.click('[data-form="enquiry"] [type=submit]');
await p.waitForFunction(() => /short while ago|call you back/i.test(document.querySelector('[data-form="enquiry"] [data-err]')?.textContent || ""), null, { timeout: 15000 });
check("Same number is not called twice in 6 hours", calls.length === before);

// A different visitor: the saved agent is reused, not created again
const phone2 = "8" + String(Date.now() + 7).slice(-9);
await p.fill("#eq-name", "Ravi Meena"); await p.fill("#eq-phone", phone2); await p.click('[data-form="enquiry"] [type=submit]');
await p.waitForFunction(p2 => [...document.querySelectorAll('[data-form="enquiry"] [data-err]')].some(e => /within a minute/i.test(e.textContent)), null, { timeout: 15000 }).catch(() => {});
await wait(500);
check("Agent is reused for the next visitor", agents.length === 1 && calls.at(-1)?.url === "/calls/dispatch" && calls.at(-1)?.body.agent_id === 5150 && calls.at(-1)?.body.to_number === "+91" + phone2);

// Requests that bypass the form are refused
const r1 = await fetch("http://127.0.0.1:8787/callback", { method: "POST", headers: { origin: BASE, "content-type": "application/json" }, body: JSON.stringify({ enquiryId: "doesNotExist123" }) });
check("Unknown enquiry is refused", r1.status === 404);
const r2 = await fetch("http://127.0.0.1:8787/callback", { method: "POST", headers: { origin: "https://evil.example", "content-type": "application/json" }, body: "{}" });
check("Other websites are refused", r2.status === 403);

// Scheduled job (cron): night-time enquiry → morning call, retry when not answered, result for the admin
const tick = async () => { await fetch("http://127.0.0.1:8787/__scheduled?cron=*%2F5+*+*+*+*"); await wait(2000); };
const due = () => ({ autoCallDue: Date.now() - 1000 });
const ph3 = "6" + String(Date.now() + 11).slice(-9);
const qref = await db.collection("enquiries").add({ name: "Suman Rathore", phone: ph3, msg: "Bakery", createdAt: Date.now(), status: "new", autoCall: "morning", autoCallNote: "AI will call at 9:00 am", ...due() });
const q = async () => (await qref.get()).data();
let n1 = calls.length; await tick(); let d = await q();
const c1 = calls.slice(n1).find(x => x.url === "/calls/dispatch");
check("Morning: a night-time enquiry is called by the scheduled job", c1?.body.to_number === "+91" + ph3 && c1?.body.metadata.enquiry_id === qref.id && d.autoCall === "placed" && d.autoCallTries === 1 && d.autoCallDue > Date.now(), JSON.stringify(d));
logs.push({ id: 9001, to_number: "+91" + ph3, call_status: "no-answer", total_call_duration_seconds: 0, metadata: { enquiry_id: qref.id } });
await qref.update(due()); await tick(); d = await q();
check("Not answered: a retry is set for about 30 minutes later", d.autoCall === "retry" && d.autoCallDue - Date.now() > 25 * 60e3 && d.autoCallDue - Date.now() < 31 * 60e3 && /^Not answered: AI will try again at \d+:\d\d [ap]m$/.test(d.autoCallNote), JSON.stringify(d));
n1 = calls.length; await qref.update(due()); await tick(); d = await q();
check("Retry: the same visitor is called again (the 6-hour rule doesn't block their own retry)", calls.slice(n1).some(x => x.url === "/calls/dispatch" && x.body.to_number === "+91" + ph3) && d.autoCall === "placed" && d.autoCallTries === 2, JSON.stringify(d));
logs.push({ id: 9002, to_number: "+91" + ph3, call_status: "completed", total_call_duration_seconds: 87, metadata: { enquiry_id: qref.id } });
await qref.update(due()); await tick(); d = await q();
check("Answered: shown as 'AI call answered (1:27)' and nothing more is scheduled", d.autoCall === "answered" && d.autoCallNote === "AI call answered (1:27)" && d.autoCallDue === undefined, JSON.stringify(d));
const ph4 = "6" + String(Date.now() + 13).slice(-9);
const r4 = await db.collection("enquiries").add({ name: "Third Try", phone: ph4, createdAt: Date.now(), status: "new", autoCall: "placed", autoCallTries: 3, autoCallAt: Date.now(), ...due() });
logs.push({ id: 9003, to_number: "+91" + ph4, call_status: "busy", metadata: { enquiry_id: r4.id } });
n1 = calls.length; await tick(); d = (await r4.get()).data();
check("After 3 tries the job stops and asks the admin to call", d.autoCall === "not answered: call manually" && d.autoCallNote === "Busy after 3 tries: call manually" && d.autoCallDue === undefined && calls.length === n1 + 1, JSON.stringify(d));
const r5 = await db.collection("enquiries").add({ name: "Already Called", phone: "6" + String(Date.now() + 17).slice(-9), createdAt: Date.now(), status: "contacted", autoCall: "morning", ...due() });
n1 = calls.length; await tick(); d = (await r5.get()).data();
check("No morning call once the admin has marked the enquiry contacted", d.autoCall === "not called: already contacted" && d.autoCallDue === undefined && !calls.slice(n1).some(x => x.url === "/calls/dispatch"), JSON.stringify(d));
const r6 = await db.collection("enquiries").add({ name: "Still Ringing", phone: "6" + String(Date.now() + 19).slice(-9), createdAt: Date.now(), status: "new", autoCall: "placed", autoCallTries: 1, autoCallAt: Date.now(), ...due() });
await tick(); d = (await r6.get()).data();
check("No result yet: the job looks again in 5 minutes", d.autoCall === "placed" && d.autoCallDue - Date.now() > 4 * 60e3, JSON.stringify(d));

// A call that fails does not use up the visitor's limits
failDispatch = true;
for (let i = 0; i < 3; i++) {
  const ph = "7" + String(Date.now() + i).slice(-9);
  await p.fill("#eq-name", "Test " + i); await p.fill("#eq-phone", ph); await p.click('[data-form="enquiry"] [type=submit]');
  await p.waitForFunction(() => /call you back/i.test(document.querySelector('[data-form="enquiry"] [data-err]')?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
  await wait(600);
}
const fe = (await db.collection("enquiries").where("name", "==", "Test 2").get()).docs[0]?.data();
check("Failed calls are not counted, and the admin sees why", /API key is wrong/.test(fe?.autoCall || ""), fe?.autoCall);

// Admin: "AI call now" on any enquiry, with the exact result on screen
const env2 = { ...process.env, FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099", FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080", FIREBASE_PROJECT_ID: "demo-skca", ADMIN_USERNAME: "Omkarshing94", ADMIN_PASSWORD: process.env.TEST_ADMIN_PASSWORD || "test-pass-123" };
require("node:child_process").execFileSync("node", ["scripts/create-admin.mjs"], { env: env2, stdio: "ignore" });
const ap = await b.newPage(); ap.on("pageerror", e => errs.push(e.message)); ap.on("console", m => { if (/^CSP blocked/.test(m.text())) errs.push(m.text()); });
await ap.addInitScript(() => document.addEventListener("securitypolicyviolation", e => console.error(`CSP blocked ${e.blockedURI} (${e.violatedDirective})`)));
await ap.goto(BASE + "/#/admin"); await ap.waitForSelector('[data-form="admin-login"]');
await ap.fill("#ad-user", "Omkarshing94"); await ap.fill("#ad-pass", env2.ADMIN_PASSWORD); await ap.click('[data-form="admin-login"] [type=submit]');
await ap.waitForSelector(".admin-nav", { timeout: 15000 });
await ap.goto(BASE + "/#/admin/enquiries"); await ap.waitForSelector('[data-action="eq-ai-call"]', { timeout: 15000 });
check("Admin sees the AI call result on the enquiry", /AI call answered \(1:27\)/.test(await ap.locator(".eq-card", { hasText: "Suman Rathore" }).first().textContent()));
const card = ap.locator(".eq-card", { hasText: "Kavita Joshi" }).first();
await card.locator('[data-action="eq-ai-call"]').click();
await ap.waitForFunction(() => /Call not placed|AI call placed/.test(document.getElementById("toast")?.textContent || ""), null, { timeout: 15000 });
check("Admin sees the exact reason when OmniDimension refuses", /API key is wrong/.test(await ap.textContent("#toast")), await ap.textContent("#toast"));
failDispatch = false; const n0 = calls.length; await wait(3500);
await card.locator('[data-action="eq-ai-call"]').click();
await ap.waitForFunction(() => /AI call placed\. The phone/.test(document.getElementById("toast")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
check("Admin can call an old enquiry again, past the 6-hour limit", /AI call placed\. The phone/.test(await ap.textContent("#toast")) && calls.length > n0 && calls.at(-1).body.to_number === "+91" + phone, await ap.textContent("#toast"));
const r3 = await fetch("http://127.0.0.1:8787/callback", { method: "POST", headers: { origin: BASE, "content-type": "application/json", authorization: "Bearer not-a-real-token" }, body: JSON.stringify({ enquiryId: enq.id }) });
check("Only the admin can use the no-limits call", r3.status === 403);
await ap.close();

// Admin can switch it off
await db.doc("settings/site").set({ callbackOn: false }, { merge: true }); await wait(1500);
check("Switched off: form goes back to a normal call-back request", /Book a free call back/.test(await p.textContent("#enq-title")));
check("No JavaScript errors", errs.length === 0, errs.join(" | "));
await b.close(); mock.close();
await db.doc("settings/site").set({ callbackReady: false, callbackOn: FieldValue.delete(), otpUrl: FieldValue.delete() }, { merge: true });
console.log(fails ? `\n${fails} failed` : "\nAll call-back checks passed"); process.exit(fails ? 1 : 0);
