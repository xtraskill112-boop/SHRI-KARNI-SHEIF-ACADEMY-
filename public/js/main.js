// Router + event wiring. Pages are plain HTML strings re-rendered when data changes.
import { S, onChange } from "./data.js";
import { copyText, smooth, reduced } from "./ui.js";
import * as site from "./site.js";
import * as stu from "./student.js";
import * as adm from "./admin.js";

const app = document.getElementById("app");
const ui = { level: "All", q: "", cat: "all", paid: null };
const actions = { ...site.actions, ...stu.actions, ...adm.actions };
const forms = { ...site.forms, ...stu.forms, ...adm.forms };
let lastKey = "", pendingScroll = null;

function parse() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [path, qs] = raw.split("?");
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  const q = Object.fromEntries(new URLSearchParams(qs || ""));
  return { parts, q, key: raw };
}
function view({ parts, q }) {
  const [a, b, c] = parts;
  switch (a) {
    case undefined: case "": return [site.viewHome(ui), `${S.settings.name} · ${S.settings.tagline}`];
    case "course": return [site.viewCourse(b), (S.courses.find(x => x.id === b)?.title || "Course") + " · " + S.settings.name];
    case "login": return [site.viewLogin(q.next), "Log in · " + S.settings.name];
    case "register": return [site.viewRegister(q.next), "Create account · " + S.settings.name];
    case "forgot": return [site.viewForgot(), "Reset password · " + S.settings.name];
    case "verify-email": return [site.viewVerifyEmail(q.next), "Verify your email · " + S.settings.name];
    case "checkout": return [site.viewCheckout(b, c, ui), "Checkout · " + S.settings.name];
    case "dashboard": return [stu.viewDashboard(), "My classes · " + S.settings.name];
    case "learn": return [stu.viewLearn(b, c), (S.courses.find(x => x.id === b)?.title || "Lesson") + " · " + S.settings.name];
    case "payments": return [stu.viewPayments(), "My payments · " + S.settings.name];
    case "notifications": return [stu.viewNotifications(), "Notifications · " + S.settings.name];
    case "profile": return [stu.viewProfile(), "Profile · " + S.settings.name];
    case "certificate": return [stu.viewCertificate(b), "Certificate · " + S.settings.name];
    case "admin": return [adm.viewAdmin(b || "dash", c), "Admin · " + S.settings.name];
    default: return [site.viewHome(ui), S.settings.name];
  }
}

/* keep what the user typed, their focus and scroll when live data re-renders the same page */
function capture() {
  const vals = {};
  app.querySelectorAll("input[id],textarea[id],select[id]").forEach(el => {
    if (el.type === "file") return;
    if (el.type === "checkbox" || el.type === "radio") { if (el.checked !== el.defaultChecked) vals[el.id] = { checked: el.checked }; }
    else if (el.tagName === "SELECT") { const def = [...el.options].find(o => o.defaultSelected)?.value ?? el.options[0]?.value; if (el.value !== def) vals[el.id] = { value: el.value }; }
    else if (el.value !== el.defaultValue) vals[el.id] = { value: el.value };
  });
  const f = document.activeElement;
  return { vals, focus: f && app.contains(f) && f.id ? { id: f.id, s: f.selectionStart, e: f.selectionEnd } : null, y: scrollY };
}
function restore(k) {
  for (const [id, st] of Object.entries(k.vals)) { const el = document.getElementById(id); if (!el) continue; if ("checked" in st) el.checked = st.checked; else el.value = st.value; }
  if (k.focus) { const el = document.getElementById(k.focus.id); if (el) { el.focus({ preventScroll: true }); try { if (k.focus.s != null) el.setSelectionRange(k.focus.s, k.focus.e); } catch (e) {} } }
  window.scrollTo({ top: k.y, behavior: "instant" });
}
function render() {
  if (!S.ready) return;
  const route = parse();
  const same = route.key === lastKey;
  const keep = same ? capture() : null;
  if (!same) { ui.paid = null; document.querySelectorAll(".modal").forEach(m => m.remove()); }
  const [html, title] = view(route);
  if (!html) return; // view redirected
  const kept = same ? [...app.querySelectorAll("[data-keep][id]")] : []; // e.g. a playing video
  app.classList.toggle("still", same);
  app.innerHTML = html;
  kept.forEach(old => { const nw = document.getElementById(old.id); if (nw && nw.dataset.keep === old.dataset.keep) nw.replaceWith(old); });
  document.title = title;
  lastKey = route.key;
  reveal(same);
  if (keep) restore(keep);
  else if (pendingScroll) { const id = pendingScroll; pendingScroll = null; requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: smooth(), block: "start" })); }
  else window.scrollTo({ top: 0, behavior: "instant" });
  // after-render work
  const p = route.parts[0];
  if (p === "learn") stu.hydrateLesson();
  if (p === "checkout") site.prepCheckout(rerender);
  if (p === "verify-email") site.prepVerify();
  if (p === "login") site.prepFingerprintLogin();
  if (p === "profile") stu.prepFingerprintCard(rerender);
  if (p === "admin") adm.prepAdmin().then(() => { if (S.gateway && route.parts[1] === "website" && document.querySelector('[data-form="pay"]') && !app.dataset.gw) { app.dataset.gw = 1; rerender(); } });
}
const rerender = () => render();
/* fade sections in as they scroll into view (skipped on live re-renders and for reduced motion) */
let io;
function reveal(instant) {
  const els = app.querySelectorAll(".rv");
  if (instant || reduced() || !("IntersectionObserver" in window)) { els.forEach(el => el.classList.add("in")); return; }
  io?.disconnect();
  io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px" });
  els.forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 70}ms`; io.observe(el); });
}
onChange(render);
window.addEventListener("hashchange", render);

document.addEventListener("click", e => {
  const t = e.target;
  if (!t.closest(".menu")) document.querySelectorAll(".menu-pop").forEach(m => { m.hidden = true; });
  if (t.closest(".mobile-nav a")) document.getElementById("mobile-nav")?.classList.remove("open");
  const copyEl = t.closest("[data-copy]");
  if (copyEl) { e.preventDefault(); return copyText(copyEl.dataset.copy, copyEl.dataset.label || "Text"); }
  const thenEl = t.closest("[data-then]");
  if (thenEl && thenEl.tagName === "A") { pendingScroll = thenEl.dataset.then; if (location.hash === thenEl.getAttribute("href")) { e.preventDefault(); render(); } return; }
  const sc = t.closest("[data-scroll]");
  if (sc) { const id = sc.dataset.scroll; if (parse().parts.length) { pendingScroll = id; location.hash = "#/"; } else document.getElementById(id)?.scrollIntoView({ behavior: smooth(), block: "start" }); return; }
  const lv = t.closest("[data-level]");
  if (lv) { ui.level = lv.dataset.level; return render(); }
  const ac = t.closest("[data-action]");
  if (ac && actions[ac.dataset.action]) { e.preventDefault(); actions[ac.dataset.action](ac, ui, rerender); }
});
document.addEventListener("submit", e => {
  const f = e.target.closest("[data-form]");
  if (!f) return;
  e.preventDefault();
  forms[f.dataset.form]?.(f, ui, rerender);
});
document.addEventListener("change", e => {
  const el = e.target;
  if (el.dataset.change) adm.changes[el.dataset.change]?.(el);
  if (el.dataset.upload) adm.uploads[el.dataset.upload]?.(el);
});
document.addEventListener("input", e => {
  const el = e.target;
  if (el.dataset.search) { adm.searches[el.dataset.search]?.(el); render(); }
  if (el.dataset.filter === "courses") { ui.q = el.value; render(); }
  if (el.dataset.vcheck) adm.vcheck(el);
  if (el.name === "utr") el.value = el.value.replace(/\D/g, "").slice(0, 12);
});
document.addEventListener("toggle", e => {
  const d = e.target;
  if (d.dataset?.toggleLesson) adm.toggles.lesson(d.dataset.toggleLesson, d.open);
}, true);

render();
// Render even if Firestore is slow to answer, once auth is known.
setTimeout(() => { if (!S.ready) app.innerHTML = `<div class="boot"><div class="spinner"></div>Still loading… check your internet connection.</div>`; }, 12000);
