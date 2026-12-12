// Accessibility + touch-target audit (axe-core, WCAG 2.2 AA) of every page on phone, desktop and dark mode.
// Run on the emulators after tests/e2e.mjs has created its data: node tests/a11y.mjs
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const B = "http://127.0.0.1:5050";
const b = await chromium.launch(); const out = {};
async function audit(page, name, mobile) {
  await page.evaluate(src => { if (!window.axe) (0, eval)(src); }, AXE); // through DevTools: the site's CSP rightly blocks injected <script> tags
  const r = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] } })).violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, help: v.help, targets: v.nodes.slice(0, 4).map(n => n.target.join(" ") + " | " + (n.failureSummary || "").split("\n").slice(1, 2).join(" ").slice(0, 140)) })));
  let small = [], tinyFont = [];
  if (mobile) {
    small = await page.evaluate(() => [...document.querySelectorAll("a[href],button,input,select,textarea,summary,[role=button],label.check input")].filter(e => { const s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden" || e.closest("[hidden]")) return false; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false;
      const inline = e.tagName === "A" && s.display === "inline" && e.closest("p,li,small,span,dd"); if (inline) return false; return r.width < 44 || r.height < 44; }).slice(0, 60).map(e => { const r = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()}${e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).join(".") : ""} ${Math.round(r.width)}x${Math.round(r.height)} "${(e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 24)}"`; }));
    tinyFont = await page.evaluate(() => [...document.querySelectorAll("input,select,textarea")].filter(e => parseFloat(getComputedStyle(e).fontSize) < 16 && e.offsetParent).map(e => `${e.id || e.name || e.type} ${getComputedStyle(e).fontSize}`));
  }
  out[name] = { axe: r, small, tinyFont };
}
// Anything the Content-Security-Policy blocks on any audited page is reported as a failure too.
const csp = new Set();
async function watchCsp(ctx) {
  await ctx.exposeFunction("__csp", t => csp.add(t));
  await ctx.addInitScript(() => document.addEventListener("securitypolicyviolation", e => window.__csp(`${e.violatedDirective} ${e.blockedURI} on ${location.hash}`)));
}
async function loginStudent(p) { await p.goto(B + "/#/login"); await p.waitForSelector("#li-email"); await p.fill("#li-email", "priya@example.com"); await p.fill("#li-pass", "secret123"); await p.click('[data-form="login"] [type=submit]'); await p.waitForTimeout(2500); }
async function loginAdmin(p) { await p.goto(B + "/#/admin"); await p.waitForSelector("#ad-user"); await p.fill("#ad-user", "Omkarshing94"); await p.fill("#ad-pass", "test-pass-123"); await p.click('[data-form="admin-login"] [type=submit]'); await p.waitForSelector(".admin-nav"); await p.waitForTimeout(3500); }
for (const [mode, opts, mobile] of [["mobile", { ...devices["Pixel 7"] }, true], ["desktop", { viewport: { width: 1366, height: 900 } }, false], ["dark", { ...devices["Pixel 7"], colorScheme: "dark" }, false]]) {
  const c = await b.newContext(opts); await watchCsp(c); const p = await c.newPage();
  for (const [n, h] of [["home", "/#/"], ["course", "/#/course/paneer"], ["login", "/#/login"], ["register", "/#/register"]]) { await p.goto(B + h); await p.waitForTimeout(2200); await p.evaluate(() => document.querySelectorAll(".rv").forEach(e => e.classList.add("in"))); await audit(p, `${mode}:${n}`, mobile); }
  await loginStudent(p);
  for (const [n, h] of [["dashboard", "/#/dashboard"], ["learn", "/#/learn/rajasthani/l2"], ["checkout", "/#/checkout/plan/monthly"], ["payments", "/#/payments"], ["profile", "/#/profile"]]) { await p.goto(B + h); await p.waitForTimeout(2000); await audit(p, `${mode}:${n}`, mobile); }
  await c.close();
  const c2 = await b.newContext(opts); await watchCsp(c2); const a = await c2.newPage(); await loginAdmin(a);
  for (const t of ["dash", "payments", "students", "courses", "course/rajasthani", "plans", "enquiries", "website"]) { await a.goto(B + "/#/admin/" + t); await a.waitForTimeout(1300); await audit(a, `${mode}:admin-${t}`, mobile); }
  await c2.close();
}
writeFileSync((process.env.SHOTS || "test-results") + "/a11y.json", JSON.stringify(out, null, 1));
// summary
const agg = {};
for (const [pg, r] of Object.entries(out)) for (const v of r.axe) { const k = `${v.impact} ${v.id}`; (agg[k] ||= { help: v.help, pages: [], n: 0 }); agg[k].pages.push(pg); agg[k].n += v.n; }
for (const [k, v] of Object.entries(agg).sort()) console.log(`${k} (${v.n} nodes) — ${v.help}\n   pages: ${v.pages.join(", ")}`);
const smallAll = new Set(); for (const [pg, r] of Object.entries(out)) r.small.forEach(s => smallAll.add(s.replace(/ \d+x\d+/, m => m)));
console.log("\nSMALL TARGETS (mobile) unique:", smallAll.size); [...smallAll].slice(0, 80).forEach(s => console.log("  " + s));
const tf = new Set(); for (const r of Object.values(out)) r.tinyFont.forEach(s => tf.add(s)); console.log("\nINPUT FONT <16px:", [...tf].join(", "));
await b.close();
if (csp.size) { console.log("\nBLOCKED BY CSP:"); [...csp].forEach(t => console.log("  " + t)); } else console.log("\nNothing blocked by the Content-Security-Policy");
const total = Object.values(out).reduce((n, r) => n + r.axe.length, 0); console.log(total ? `\n${total} accessibility problem(s)` : "\nNo accessibility problems found"); process.exit(total || csp.size ? 1 : 0);
