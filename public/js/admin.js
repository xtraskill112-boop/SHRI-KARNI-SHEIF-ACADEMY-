// Admin panel — everything the academy owner manages, without touching code.
import { S, accessOf, courseProgress, adminLogin, logout, approvePayment, rejectPayment, grantManual, setAccess, revokeCourse, saveCourse, saveContent, adminContent, deleteCourse, deleteLessonContent, removeSampleCourses, adminCallReady, adminCallNow, savePlan, deletePlan, saveSettings, saveReview, deleteReview, setEnquiry, deleteEnquiry, broadcast, deleteNote, setStaff, changePassword, uploadFile, saveImage, storageAvailable, loadStarter, friendly, gatewayStatus } from "./data.js";
import { esc, inr, fdate, ftime, digits, prettyPhone, ic, avatar, cover, logoHTML, toast, confirmBox, showImage, downloadCSV, videoSource, uid as rid, DAY } from "./ui.js";
import { go } from "./site.js";
import { COURSES as STARTER_COURSES, PLANS as STARTER_PLANS } from "./starter.js";

export const actions = {}, forms = {};
const TABS = [["dash", "Dashboard", "grid"], ["payments", "Payments", "rupee"], ["students", "Students", "users"], ["courses", "Courses", "book"], ["plans", "Fees & plans", "tag"], ["reports", "Reports", "note"], ["enquiries", "Enquiries", "chat"], ["notify", "Notifications", "bell"], ["website", "Website", "sliders"], ["staff", "Staff & login", "shield"]];
const GROUPS = [["Overview", ["dash", "reports"]], ["Sales", ["payments", "plans"]], ["Learning", ["students", "courses"]], ["Engagement", ["enquiries", "notify"]], ["Settings", ["website", "staff"]]];
const ui = { gq: "", payFilter: "pending", paySearch: "", stuFilter: "all", stuSearch: "", from: "", to: "", contents: {}, openLesson: null };
const user = id => S.adm.users.find(u => u.id === id) || {};
const isPaid = p => p.status === "approved" || p.status === "paid";
const payChip = p => ({ approved: `<span class="chip dot ok">Approved</span>`, paid: `<span class="chip dot ok">Paid online</span>`, pending: `<span class="chip dot wait">Waiting</span>`, created: `<span class="chip">Started</span>`, failed: `<span class="chip dot bad">Failed</span>`, rejected: `<span class="chip dot bad">Rejected</span>` }[p.status] || esc(p.status));
const methodName = m => ({ razorpay: "Online", upi: "UPI (direct)", cash: "Cash", other: "Other" }[m] || m || "");
function stuStatus(uid) {
  const raw = S.adm.access[uid]; const a = accessOf(raw);
  if (a.blocked) return { key: "blocked", label: "Blocked", cls: "bad" };
  if (a.allUntil || Object.keys(a.courses).length) return { key: "active", label: "Active", cls: "ok" };
  if (S.adm.payments.some(p => p.uid === uid && p.status === "pending")) return { key: "pending", label: "Payment waiting", cls: "wait" };
  if (raw && (raw.allUntil || Object.keys(raw.courses || {}).length)) return { key: "expired", label: "Expired", cls: "bad" };
  return { key: "none", label: "No plan", cls: "" };
}
const untilOf = uid => { const a = accessOf(S.adm.access[uid]); return a.allUntil || Math.max(0, ...Object.values(a.courses)); };
const setErr = (f, msg, cls = "bad") => { const el = f.querySelector("[data-err]"); if (!el) return toast(msg, cls === "bad" ? "bad" : "ok"); el.className = "form-msg " + cls; el.textContent = msg; el.hidden = !msg; };
const v = (f, k) => (f.elements[k]?.value ?? "").toString().trim();

/* ---------- login + shell ---------- */
export function viewAdmin(tab = "dash", id = "") {
  if (!S.isAdmin) return loginView();
  const pending = S.adm.payments.filter(p => p.status === "pending").length;
  const newEq = S.adm.enquiries.filter(e => e.status === "new").length;
  const counts = { payments: pending, enquiries: newEq };
  const cur = tab === "student" ? "students" : tab === "course" ? "courses" : tab;
  const views = { dash, payments, students, student: () => studentDetail(id), courses, course: () => courseEditor(id), plans, reports, enquiries, notify, website, staff };
  const body = (views[tab] || dash)();
  const name = S.user.displayName || "Admin";
  const nav = GROUPS.map(([g, keys]) => `<div class="nav-group"><span class="ng-label">${g}</span>${keys.map(k => { const [, label, i] = TABS.find(t => t[0] === k); return `<a href="#/admin/${k}" class="anav" aria-current="${k === cur}"><span class="nav-ic">${ic(i)}</span>${label}${counts[k] ? `<span class="count num">${counts[k]}</span>` : ""}</a>`; }).join("")}</div>`).join("");
  return `<div class="admin">
    <aside class="admin-side" id="admin-side">
      <a class="brand" href="#/" aria-label="Open the website">${logoHTML(S.settings.logo)}<span class="brand-name"><b>${esc(S.settings.name.replace(/\s*chef academy\s*$/i, ""))}</b><small>Admin panel</small></span></a>
      <nav class="admin-nav" aria-label="Admin sections">${nav}</nav>
      <a class="side-site" href="#/" target="_blank" rel="noopener">${ic("eye")}<span><b>View website</b><small>Opens in a new tab</small></span></a>
      <div class="who">${avatar(name)}<div><b>${esc(name)}</b><small>${S.isOwner ? "Owner" : "Staff"}</small></div><button class="icon-btn sm" data-action="admin-logout" aria-label="Log out" title="Log out">${ic("back")}</button></div>
    </aside>
    <button class="drawer-scrim" data-action="admin-menu" aria-label="Close menu" tabindex="-1"></button>
    <div class="admin-body">
      <header class="admin-bar"><button class="icon-btn adm-menu" data-action="admin-menu" aria-label="Open menu" aria-controls="admin-side">${ic("menu")}</button>
        <div class="crumbs"><span class="hide-m">${ic("home")}</span><span class="hide-m">Admin</span><span class="hide-m">${ic("arrow")}</span><b>${(TABS.find(t => t[0] === cur) || TABS[0])[1]}</b></div>
        <div class="bar-acts"><a class="bell" href="#/admin/payments" aria-label="Payments waiting">${ic("bell")}${pending ? `<i>${pending}</i>` : ""}</a><span class="bar-user">${avatar(name)}<span><b>${esc(name)}</b><small>${S.isOwner ? "Owner" : "Staff"}</small></span></span></div></header>
      <main class="admin-main">${body}</main>
      <nav class="adm-tabbar" aria-label="Quick links">${[["dash", "Home", "grid"], ["payments", "Payments", "rupee"], ["students", "Students", "users"], ["courses", "Courses", "book"]].map(([k, l, i]) => `<a href="#/admin/${k}" ${k === cur ? 'aria-current="page"' : ""}>${ic(i)}${counts[k] ? `<i>${counts[k]}</i>` : ""}<span>${l}</span></a>`).join("")}<button type="button" data-action="admin-menu">${ic("menu")}<span>More</span></button></nav>
    </div>
  </div>`;
}
const top = (title, sub, extra = "") => `<div class="admin-top"><div><h1>${title}</h1><p>${sub}</p></div><div class="top-acts">${extra}<a class="btn btn-outline btn-sm hide-m" href="#/" target="_blank" rel="noopener">${ic("eye")}View website</a></div></div>`;
function loginView() {
  return `<main class="admin-login"><form class="auth-card" data-form="admin-login" novalidate>
    <div class="brand">${logoHTML(S.settings.logo)}<span class="brand-name"><b>${esc(S.settings.name)}</b><small>Staff login</small></span></div>
    <h1>Admin login</h1>
    ${S.user && !S.isAdmin ? `<p class="form-msg bad">You're logged in as a student (${esc(S.user.email)}). Log in with the admin username below.</p>` : ""}
    <div class="field"><label for="ad-user">Username</label><input class="input" id="ad-user" name="username" autocomplete="username" required></div>
    <div class="field"><label for="ad-pass">Password</label><div class="pw-wrap"><input class="input" id="ad-pass" name="password" type="password" autocomplete="current-password" required><button type="button" data-action="peek" aria-label="Show password">${ic("eye")}</button></div></div>
    <p class="form-msg bad" data-err hidden></p>
    <button class="btn btn-primary btn-lg btn-block" type="submit">Log in ${ic("arrow")}</button>
    <a class="text-link" href="#/" style="text-align:center">${ic("back")} Back to website</a>
  </form></main>`;
}
forms["admin-login"] = async f => {
  if (!v(f, "username") || !f.elements.password.value) return setErr(f, "Enter your username and password.");
  f.querySelector("[type=submit]").classList.add("busy");
  try { if (S.user) await logout(); await adminLogin(v(f, "username"), f.elements.password.value); toast("Welcome back!"); } // #/admin already shows the dashboard; jumping to #/admin/dash here closed any dialog the admin had just opened
  catch (e) { setErr(f, e.code === "not-admin" ? "This account doesn't have admin rights." : e.code === "auth/invalid-credential" ? "Wrong username or password." : friendly(e)); f.querySelector("[type=submit]").classList.remove("busy"); }
};
actions["admin-logout"] = async () => { await logout(); toast("Logged out."); go("#/admin"); };

/* ---------- dashboard ---------- */
const monthKey = t => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); };
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} hr ago` : m < 2880 ? "yesterday" : fdate(t); };
const waTo = (phone, text = "") => `https://wa.me/91${digits(phone).slice(-10)}${text ? "?text=" + encodeURIComponent(text) : ""}`;
const telTo = phone => `tel:+91${digits(phone).slice(-10)}`;
function dash() {
  const now = Date.now(), paid = S.adm.payments.filter(isPaid);
  const thisM = monthKey(now), sum = list => list.reduce((a, p) => a + (p.amount || 0), 0);
  const monthRev = sum(paid.filter(p => monthKey(p.createdAt) === thisM));
  const lastRev = sum(paid.filter(p => monthKey(p.createdAt) === thisM - 1));
  const totalRev = sum(paid);
  const trend = lastRev ? Math.round((monthRev - lastRev) / lastRev * 100) : null;
  const active = S.adm.users.filter(u => stuStatus(u.id).key === "active");
  const pending = S.adm.payments.filter(p => p.status === "pending");
  const newEq = S.adm.enquiries.filter(e => e.status === "new");
  const expiring = active.filter(u => untilOf(u.id) < now + 10 * DAY).sort((a, b) => untilOf(a.id) - untilOf(b.id));
  const months = []; for (let i = 5; i >= 0; i--) { const d = new Date(now); d.setDate(1); d.setMonth(d.getMonth() - i); const k = monthKey(d); months.push({ label: d.toLocaleString("en-IN", { month: "short" }), v: sum(paid.filter(p => monthKey(p.createdAt) === k)) }); }
  const watched = S.courses.map(c => ({ c, n: Object.values(S.adm.progress).reduce((a, p) => a + Object.keys((p.done || {})[c.id] || {}).length, 0) })).sort((a, b) => b.n - a.n);
  const wmax = Math.max(1, ...watched.map(w => w.n));
  const newUsers = S.adm.users.filter(u => u.createdAt > now - 7 * DAY).length;
  const hr = new Date().getHours();
  const trendChip = trend === null ? "" : `<span class="trend ${trend >= 0 ? "up" : "down"}">${trend >= 0 ? "▲" : "▼"} ${Math.abs(trend)}%</span>`;
  // recent activity: sign-ups, payments and enquiries, newest first
  const feed = [
    ...S.adm.users.map(u => ({ t: u.createdAt, icon: "user", cls: "f-user", html: `<b>${esc(u.name || "A student")}</b> created an account${u.city ? ` · ${esc(u.city)}` : ""}`, href: `#/admin/student/${u.id}` })),
    ...S.adm.payments.filter(p => p.status !== "created").map(p => ({ t: p.createdAt, icon: "rupee", cls: p.status === "pending" ? "f-wait" : isPaid(p) ? "f-paid" : "f-bad", html: `<b>${esc(p.name || "A student")}</b> ${p.status === "pending" ? "sent a UPI payment of" : isPaid(p) ? "paid" : "payment not confirmed:"} <b>${inr(p.amount)}</b> · ${esc(p.itemName || "")}`, href: p.status === "pending" ? "#/admin/payments" : `#/admin/student/${p.uid}` })),
    ...S.adm.enquiries.map(e => ({ t: e.createdAt, icon: "chat", cls: "f-eq", html: `<b>${esc(e.name || "Someone")}</b> sent an enquiry${e.msg ? `: “${esc(e.msg.slice(0, 60))}${e.msg.length > 60 ? "…" : ""}”` : ""}`, href: "#/admin/enquiries" }))
  ].filter(x => x.t).sort((a, b) => b.t - a.t).slice(0, 8);
  const q = ui.gq.trim().toLowerCase();
  const results = q.length < 2 ? null : [
    ...S.adm.users.filter(u => `${u.name} ${u.phone} ${u.email} ${u.city}`.toLowerCase().includes(q)).slice(0, 6).map(u => ({ href: `#/admin/student/${u.id}`, icon: avatar(u.name || "?"), title: esc(u.name || "Student"), sub: `${esc(prettyPhone(u.phone))} · ${esc(u.email || "")}`, tag: `<span class="chip dot ${stuStatus(u.id).cls}">${stuStatus(u.id).label}</span>` })),
    ...S.adm.payments.filter(p => p.status !== "created" && `${p.utr} ${p.name} ${p.phone}`.toLowerCase().includes(q)).slice(0, 6).map(p => ({ href: p.uid ? `#/admin/student/${p.uid}` : "#/admin/payments", icon: `<span class="res-ic">${ic("rupee")}</span>`, title: `${inr(p.amount)} · ${esc(p.name || "Student")}`, sub: `${esc(p.itemName || "")} · UTR <span class="mono">${esc(p.utr || "—")}</span> · ${ftime(p.createdAt)}`, tag: payChip(p) }))
  ];
  return top(`${hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening"}, ${esc((S.user.displayName || "Chef").split(" ")[0])}`, new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })) + `
    ${!S.courses.length ? `<div class="notice wait" style="margin:0 0 1rem"><p>${ic("star")}Your website has no courses yet. Load 6 ready-made sample courses and 2 plans (₹999 monthly, ₹5,999 for 6 months) to start, then edit them.</p><button class="btn btn-primary btn-sm" data-action="starter">Load sample content</button></div>` : ""}
    ${"Notification" in window && Notification.permission === "default" ? `<div class="notice info" style="margin:0 0 1rem"><p>${ic("bell")}Get a pop-up on this device when a student sends a UPI payment.</p><button class="btn btn-outline btn-sm" data-action="notif-perm">Turn on alerts</button></div>` : ""}
    <div class="dash-search"><div class="gsearch">${ic("search")}<input class="input" type="search" id="gsearch" data-search="g" placeholder="Search student, mobile, email or UTR" value="${esc(ui.gq)}" aria-label="Search students and payments" autocomplete="off"></div>
      ${results ? `<div class="g-results">${results.length ? results.map(r => `<a class="g-row" href="${r.href}">${r.icon}<span class="g-txt"><b>${r.title}</b><small>${r.sub}</small></span>${r.tag}</a>`).join("") : `<p class="empty">${ic("search")}Nothing matches “${esc(ui.gq)}”.</p>`}</div>` : ""}</div>
    <div class="quick">
      <a class="qa ${pending.length ? "hot" : ""}" href="#/admin/payments"><span>${ic("rupee")}</span><b>Approve payments</b>${pending.length ? `<i>${pending.length}</i>` : ""}</a>
      <a class="qa" href="#/admin/students"><span>${ic("users")}</span><b>Give access</b></a>
      <a class="qa" href="#/admin/courses"><span>${ic("video")}</span><b>Lessons & videos</b></a>
      <a class="qa" href="#/admin/notify"><span>${ic("bell")}</span><b>Send notice</b></a>
      <a class="qa ${newEq.length ? "hot" : ""}" href="#/admin/enquiries"><span>${ic("chat")}</span><b>Enquiries</b>${newEq.length ? `<i>${newEq.length}</i>` : ""}</a>
      <a class="qa" href="#/admin/website"><span>${ic("sliders")}</span><b>Edit website</b></a>
    </div>
    <div class="kpis">
      ${kpi("Fees this month", "rupee", inr(monthRev), `${trendChip}${trend === null ? new Date(now).toLocaleString("en-IN", { month: "long" }) : " vs last month"}`, "", "k4")}
      ${kpi("Total collected", "trend", inr(totalRev), `${paid.length} payment${paid.length === 1 ? "" : "s"} so far`, "", "k1")}
      ${kpi("Students", "users", S.adm.users.length, `${active.length} active · ${newUsers} new this week`, "", "k2")}
      ${kpi("To approve", "clock", pending.length, pending.length ? `UPI payments waiting · <a class="linkish" href="#/admin/payments">Review</a>` : "All payments checked", "", pending.length ? "k3 alert" : "k3")}
    </div>
    <div class="grid-a">
      <div class="panel chart"><div class="panel-head"><h2>Fees collected</h2><span class="chip">Last 6 months · ${inr(months.reduce((a, m) => a + m.v, 0))}</span></div>${barChart(months)}</div>
      <div class="panel"><div class="panel-head"><h2>Recent activity</h2><span class="live"><i></i>Live</span></div>
        ${feed.length ? `<ul class="feed">${feed.map(f => `<li><a href="${f.href}"><span class="f-ic ${f.cls}">${ic(f.icon)}</span><span class="f-txt">${f.html}<small>${ago(f.t)}</small></span></a></li>`).join("")}</ul>` : `<p class="empty">${ic("info")}Sign-ups, payments and enquiries will appear here.</p>`}</div>
    </div>
    <div class="grid-c">
      <div class="panel"><div class="panel-head"><h2>Waiting for approval</h2>${pending.length ? `<a class="linkish" href="#/admin/payments">See all</a>` : ""}</div>
        <div class="list">${pending.length ? pending.slice(0, 5).map(p => `<div class="list-row"><div class="person">${avatar(p.name || "?")}<div style="min-width:0"><b>${esc(p.name || "Student")} · ${inr(p.amount)}</b><small>${esc(p.itemName)} · UTR <span class="mono">${esc(p.utr)}</span></small></div></div><div class="acts"><button class="btn btn-ok btn-sm" data-action="approve" data-id="${p.id}">${ic("check")}Approve</button></div></div>`).join("") : `<p class="empty">${ic("check")}All payments are checked.</p>`}</div></div>
      <div class="panel"><div class="panel-head"><h2>New enquiries</h2>${newEq.length ? `<a class="linkish" href="#/admin/enquiries">See all</a>` : ""}</div>
        <div class="list">${newEq.length ? newEq.slice(0, 5).map(e => `<div class="list-row"><div class="person">${avatar(e.name || "?")}<div style="min-width:0"><b>${esc(e.name)}</b><small>${esc(prettyPhone(e.phone))} · ${ago(e.createdAt)}</small></div></div><div class="acts"><a class="btn btn-outline btn-sm icon-only" href="${telTo(e.phone)}" aria-label="Call ${esc(e.name)}">${ic("phone")}</a><a class="btn btn-sm wa icon-only" href="${waTo(e.phone, `Namaste ${e.name}, this is ${S.settings.name}. `)}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(e.name)}">${ic("chat")}</a></div></div>`).join("") : `<p class="empty">${ic("check")}No new enquiries.</p>`}</div></div>
      <div class="panel"><div class="panel-head"><h2>Plans ending soon</h2><span class="muted" style="font-size:.82rem;font-weight:600">Next 10 days</span></div>
        <div class="list">${expiring.length ? expiring.slice(0, 6).map(u => `<div class="list-row"><div class="person">${avatar(u.name || "?")}<div style="min-width:0"><b>${esc(u.name)}</b><small>ends ${fdate(untilOf(u.id))} · ${Math.max(0, Math.ceil((untilOf(u.id) - now) / DAY))} days left</small></div></div>${u.phone ? `<a class="btn btn-sm wa" href="${waTo(u.phone, `Namaste ${u.name.split(" ")[0]}, your ${S.settings.name} access ends on ${fdate(untilOf(u.id))}. Renew to keep learning: ${location.origin}`)}" target="_blank" rel="noopener">${ic("chat")}Remind</a>` : ""}</div>`).join("") : `<p class="empty">${ic("check")}No plans end in the next 10 days.</p>`}</div></div>
    </div>
    <div class="panel" style="margin-top:1rem"><div class="panel-head"><h2>Most watched courses</h2><span class="muted" style="font-size:.82rem;font-weight:600">Lessons completed by students</span></div>
      <div class="hbars two">${watched.length ? watched.map(w => `<div class="hbar"><div><span>${esc(w.c.title)}</span><span class="num muted">${w.n}</span></div><div class="track2"><i style="width:${Math.round(w.n / wmax * 100)}%"></i></div></div>`).join("") : `<p class="empty">No courses yet.</p>`}</div></div>`;
}
const kpi = (label, icon, value, sub, style, cls = "") => `<div class="kpi ${cls}" style="${style}"><div class="k-top"><span>${label}</span><span class="kb">${ic(icon)}</span></div><b>${value}</b><small>${sub}</small></div>`;
function barChart(months, h = 250) {
  const W = 620, H = h, L = 52, Rr = 8, T = 28, B = 32;
  const max = Math.max(1000, ...months.map(m => m.v)), topV = Math.ceil(max / 2000) * 2000;
  const ih = H - T - B, bw = (W - L - Rr) / months.length, y = val => T + ih - (val / topV) * ih;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Fees collected per month">
    ${[0, topV / 2, topV].map(val => `<line x1="${L}" x2="${W - Rr}" y1="${y(val)}" y2="${y(val)}" ${val ? 'stroke-dasharray="4 6"' : ""}/><text x="${L - 10}" y="${y(val) + 4}" text-anchor="end">₹${val >= 1000 ? Math.round(val / 100) / 10 + "k" : val}</text>`).join("")}
    ${months.map((m, i) => { const x = L + i * bw + bw * .2, w = bw * .6, hh = Math.max(m.v ? 4 : 0, T + ih - y(m.v)); return `<g><rect class="bar ${i === months.length - 1 ? "now" : ""}" x="${x.toFixed(1)}" y="${(T + ih - hh).toFixed(1)}" width="${w.toFixed(1)}" height="${hh.toFixed(1)}" rx="${Math.min(10, w / 3).toFixed(1)}"><title>${m.label}: ${inr(m.v)}</title></rect>${m.v && months.length <= 8 ? `<text class="val" x="${(x + w / 2).toFixed(1)}" y="${(T + ih - hh - 8).toFixed(1)}" text-anchor="middle">${inr(m.v)}</text>` : ""}<text x="${(x + w / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${m.label}</text></g>`; }).join("")}
  </svg>`;
}
actions.starter = async b => {
  if (!(await confirmBox({ title: "Load sample content?", body: "Adds 6 sample courses with lessons and recipe cards, 2 plans and default website text. You can edit or delete all of it later.", ok: "Load it" }))) return;
  b.classList.add("busy");
  try { await loadStarter(STARTER_COURSES, STARTER_PLANS); toast("Sample content loaded. Replace it with your own courses when ready."); } catch (e) { toast(friendly(e), "bad"); b.classList.remove("busy"); }
};
actions["remove-samples"] = async b => {
  const n = S.courses.filter(c => c.sample).length;
  if (!(await confirmBox({ title: `Remove ${n} sample course(s)?`, body: "They and their lessons are deleted from the website. Courses you have already edited are kept.", ok: "Remove", danger: true }))) return;
  b.classList.add("busy");
  try { await removeSampleCourses(); toast("Sample courses removed."); } catch (e) { toast(friendly(e), "bad"); b.classList.remove("busy"); }
};
actions["notif-perm"] = async () => { try { await Notification.requestPermission(); } catch (e) {} go(location.hash); };

/* ---------- payments ---------- */
function payments() {
  const f = ui.payFilter, q = ui.paySearch.toLowerCase();
  const match = p => f === "all" ? p.status !== "created" : f === "done" ? isPaid(p) : f === "bad" ? ["rejected", "failed"].includes(p.status) : p.status === f;
  const list = S.adm.payments.filter(match).filter(p => !q || `${p.name} ${p.phone} ${p.email} ${p.utr} ${p.itemName}`.toLowerCase().includes(q));
  const n = k => S.adm.payments.filter(p => k === "all" ? p.status !== "created" : k === "done" ? isPaid(p) : k === "bad" ? ["rejected", "failed"].includes(p.status) : p.status === k).length;
  return top("Payments", "UPI payments need your approval. Online payments open access automatically.") + `
    <div class="toolbar"><div class="seg" role="group" aria-label="Filter payments">${[["pending", "Waiting"], ["done", "Successful"], ["bad", "Rejected / failed"], ["all", "All"]].map(([k, l]) => `<button data-action="payfilter" data-k="${k}" aria-pressed="${f === k}">${l}<span class="n num">${n(k)}</span></button>`).join("")}</div>
      <div class="search">${ic("search")}<input class="input" type="search" id="srch-pay" data-search="pay" placeholder="Search name, phone, UTR" value="${esc(ui.paySearch)}" aria-label="Search payments"></div></div>
    ${f === "pending" && list.length ? `<p class="muted" style="margin:-.25rem 0 1rem;font-weight:600">${ic("info")} Open your UPI app or bank statement, find a credit of the same amount with the same UTR, then approve.</p>` : ""}
    ${list.length ? `<div class="table-wrap" tabindex="0" role="region" aria-label="Table"><table><thead><tr><th>Student</th><th>For</th><th class="r">Amount</th><th>Method & ref</th><th>Proof</th><th>Date</th><th>Status</th><th class="r">Action</th></tr></thead><tbody>
    ${list.map(p => `<tr><td><a class="person" href="#/admin/student/${esc(p.uid)}" style="color:inherit;text-decoration:none">${avatar(p.name || "?")}<div><b>${esc(p.name || "Student")}</b><span class="sub num">${esc(prettyPhone(p.phone) || p.email)}</span></div></a></td><td>${esc(p.itemName)}</td><td class="r num"><b>${inr(p.amount)}</b></td><td>${methodName(p.method)}<span class="sub mono">${esc(p.utr || p.razorpay?.paymentId || p.id)}</span></td><td>${p.proof ? `<img class="proof" src="${esc(p.proof)}" alt="Screenshot" data-action="zoom" data-src="${esc(p.proof)}">` : `<span class="muted">—</span>`}</td><td class="num">${ftime(p.createdAt)}</td><td>${payChip(p)}${p.note ? `<span class="sub">${esc(p.note)}</span>` : ""}</td>
      <td class="r">${p.status === "pending" ? `<div class="acts"><button class="btn btn-ok btn-sm" data-action="approve" data-id="${p.id}">${ic("check")}Approve</button><button class="btn btn-bad btn-sm" data-action="reject" data-id="${p.id}">Reject</button></div>` : `<span class="muted" style="font-size:.85rem;font-weight:600">${isPaid(p) ? "Access given" : "—"}</span>`}</td></tr>`).join("")}
    </tbody></table></div>` : `<div class="panel"><p class="empty">${ic("check")}Nothing here.${f === "pending" ? " New UPI payments from students appear here." : ""}</p></div>`}`;
}
actions.payfilter = b => { ui.payFilter = b.dataset.k; go(location.hash); };
actions.zoom = b => showImage(b.dataset.src);
actions.approve = async b => {
  const p = S.adm.payments.find(x => x.id === b.dataset.id); if (!p) return;
  b.classList.add("busy");
  try { const acc = await approvePayment(p); toast(`Approved. ${p.name || "Student"} has access${p.kind === "plan" ? ` till ${fdate(acc.allUntil)}` : ""}.`); }
  catch (e) { toast(friendly(e), "bad"); b.classList.remove("busy"); }
};
actions.reject = async b => {
  const p = S.adm.payments.find(x => x.id === b.dataset.id); if (!p) return;
  const r = await confirmBox({ title: `Reject ${inr(p.amount)} from ${p.name || "student"}?`, body: "The student is told the reason and asked to check the UTR or pay again.", ok: "Reject payment", danger: true,
    html: `<div class="field"><label for="rj-why">Reason</label><select class="select" id="rj-why" name="why"><option>Payment not found in the academy's UPI account</option><option>Amount paid is different from the fee</option><option>UPI reference number is wrong</option><option>Duplicate payment request</option></select></div>` });
  if (!r) return;
  try { await rejectPayment(p, r.why); toast("Payment rejected and the student was told."); } catch (e) { toast(friendly(e), "bad"); }
};

/* ---------- students ---------- */
function students() {
  const q = ui.stuSearch.toLowerCase(), f = ui.stuFilter;
  const list = S.adm.users.filter(u => (f === "all" || stuStatus(u.id).key === f) && (!q || `${u.name} ${u.phone} ${u.email} ${u.city}`.toLowerCase().includes(q)));
  const n = k => S.adm.users.filter(u => k === "all" || stuStatus(u.id).key === k).length;
  const totalL = S.courses.reduce((a, c) => a + c.lessons.length, 0) || 1;
  return top("Students", `${S.adm.users.length} registered · ${n("active")} active`, `<button class="btn btn-ghost btn-sm" data-action="export-students">${ic("note")}Export CSV</button>`) + `
    <div class="toolbar"><div class="seg" role="group" aria-label="Filter students">${[["all", "All"], ["active", "Active"], ["pending", "Payment waiting"], ["expired", "Expired"], ["none", "No plan"], ["blocked", "Blocked"]].map(([k, l]) => `<button data-action="stufilter" data-k="${k}" aria-pressed="${f === k}">${l}<span class="n num">${n(k)}</span></button>`).join("")}</div>
      <div class="search">${ic("search")}<input class="input" type="search" id="srch-stu" data-search="stu" placeholder="Search name, mobile, email, city" value="${esc(ui.stuSearch)}" aria-label="Search students"></div></div>
    ${list.length ? `<div class="table-wrap" tabindex="0" role="region" aria-label="Table"><table><thead><tr><th>Student</th><th>Contact</th><th>Joined</th><th>Status</th><th>Access till</th><th>Progress</th><th class="r"><span class="sr">Actions</span></th></tr></thead><tbody>
    ${list.map(u => { const st = stuStatus(u.id), t = untilOf(u.id), done = Object.values((S.adm.progress[u.id] || {}).done || {}).reduce((a, x) => a + Object.keys(x).length, 0); return `<tr><td><a class="person" href="#/admin/student/${esc(u.id)}" style="color:inherit;text-decoration:none">${avatar(u.name || "?")}<div><b>${esc(u.name)}</b><span class="sub">${esc(u.city || "")}</span></div></a></td><td class="num">${esc(prettyPhone(u.phone))}<span class="sub">${esc(u.email)}${u.emailVerified ? ` <span class="chip ok" title="Email verified">${ic("check")}verified</span>` : ""}</span></td><td class="num">${fdate(u.createdAt)}</td><td><span class="chip dot ${st.cls}">${st.label}</span></td><td class="num">${t ? (t > 4e12 ? "Lifetime" : fdate(t)) : "—"}</td><td style="min-width:120px"><span class="num" style="font-size:.85rem;font-weight:700">${done} lessons</span><span class="progress"><i style="width:${Math.min(100, Math.round(done / totalL * 100))}%"></i></span></td><td class="r"><div class="acts">${u.phone ? `<a class="btn btn-outline btn-sm icon-only" href="${telTo(u.phone)}" aria-label="Call ${esc(u.name)}">${ic("phone")}</a><a class="btn btn-sm wa icon-only" href="${waTo(u.phone)}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(u.name)}">${ic("chat")}</a>` : ""}<a class="btn btn-ghost btn-sm" href="#/admin/student/${esc(u.id)}">Manage</a></div></td></tr>`; }).join("")}
    </tbody></table></div>` : `<div class="panel"><p class="empty">No students match.</p></div>`}`;
}
actions.stufilter = b => { ui.stuFilter = b.dataset.k; go(location.hash); };
actions["export-students"] = () => {
  downloadCSV(`students-${new Date().toISOString().slice(0, 10)}.csv`, [["Name", "Mobile", "Email", "City", "Joined", "Status", "Access till", "Lessons done"],
    ...S.adm.users.map(u => [u.name, u.phone, u.email, u.city, fdate(u.createdAt), stuStatus(u.id).label, untilOf(u.id) ? fdate(untilOf(u.id)) : "", Object.values((S.adm.progress[u.id] || {}).done || {}).reduce((a, x) => a + Object.keys(x).length, 0)])]);
};

function studentDetail(uidv) {
  const u = user(uidv);
  if (!u.id) return top("Student", "") + `<div class="panel"><p class="empty">Student not found. <a href="#/admin/students">Back to students</a></p></div>`;
  const raw = S.adm.access[uidv] || {}, a = accessOf(raw), st = stuStatus(uidv);
  const pays = S.adm.payments.filter(p => p.uid === uidv && p.status !== "created");
  const prog = S.adm.progress[uidv] || {};
  return top(esc(u.name), `<a href="#/admin/students" class="text-link">${ic("back")} All students</a>`, `${u.phone ? `<a class="btn btn-sm wa" href="https://wa.me/91${digits(u.phone).slice(-10)}" target="_blank" rel="noopener">${ic("chat")}WhatsApp</a>` : ""}`) + `
    <div class="ed-grid"><div style="display:grid;gap:1rem">
      <div class="panel"><div class="panel-head"><h2>Course access</h2><span class="chip dot ${st.cls}">${st.label}</span></div>
        <div class="access-row"><div><b>All courses (plan)</b><div class="muted num" style="font-size:.9rem">${raw.allUntil ? (raw.allUntil > Date.now() ? `Open till ${fdate(raw.allUntil)}` : `Ended ${fdate(raw.allUntil)}`) : "No plan yet"}</div></div><div class="acts">${raw.allUntil > Date.now() ? `<button class="btn btn-bad btn-sm" data-action="end-all" data-uid="${esc(uidv)}">End now</button>` : ""}</div></div>
        ${Object.entries(raw.courses || {}).map(([cid, t]) => { const c = S.courses.find(x => x.id === cid); return `<div class="access-row"><div><b>${esc(c?.title || cid)}</b><div class="muted num" style="font-size:.9rem">${t > 4e12 ? "Lifetime" : t > Date.now() ? `Open till ${fdate(t)}` : `Ended ${fdate(t)}`}</div></div><button class="btn btn-bad btn-sm" data-action="revoke" data-uid="${esc(uidv)}" data-cid="${esc(cid)}">Remove</button></div>`; }).join("")}
        <form class="form" data-form="grant" data-uid="${esc(uidv)}" style="border-top:1px dashed var(--line);padding-top:1rem" novalidate>
          <b>Give access</b><span class="hint" style="margin-top:-.6rem">For students who paid cash, or to extend a plan. Adds on top of current access.</span>
          <div class="form-row"><div class="field"><label for="gr-item">What</label><select class="select" id="gr-item" name="item">${S.plans.map(p => `<option value="plan:${esc(p.id)}">All courses · ${esc(p.name)} (${p.months} mo)</option>`).join("")}${S.courses.map(c => `<option value="course:${esc(c.id)}">Only: ${esc(c.title)}</option>`).join("")}</select></div>
            <div class="field"><label for="gr-months">Months <span class="muted">(0 = lifetime, course only)</span></label><input class="input num" id="gr-months" name="months" inputmode="numeric" placeholder="as per plan"></div></div>
          <div class="form-row"><div class="field"><label for="gr-amt">Amount received (₹)</label><input class="input num" id="gr-amt" name="amount" inputmode="numeric" placeholder="0 if free"></div>
            <div class="field"><label for="gr-method">Paid by</label><select class="select" id="gr-method" name="method"><option value="cash">Cash</option><option value="upi">UPI</option><option value="other">Other</option></select></div></div>
          <p class="form-msg bad" data-err hidden></p><div><button class="btn btn-ok" type="submit">${ic("check")}Give access</button></div></form>
        <div style="border-top:1px dashed var(--line);padding-top:1rem;display:flex;gap:.6rem;flex-wrap:wrap;align-items:center"><button class="btn ${raw.blocked ? "btn-ok" : "btn-bad"} btn-sm" data-action="block" data-uid="${esc(uidv)}">${raw.blocked ? "Unblock student" : "Block student"}</button><span class="hint">Blocked students can log in but can't watch paid lessons.</span></div>
      </div>
      <div class="panel"><div class="panel-head"><h2>Payments</h2></div>${pays.length ? `<div class="list">${pays.map(p => `<div class="list-row"><div><b>${esc(p.itemName)} · ${inr(p.amount)}</b><small>${ftime(p.createdAt)} · ${methodName(p.method)} ${esc(p.utr || "")}</small></div>${payChip(p)}</div>`).join("")}</div>` : `<p class="empty">No payments.</p>`}</div>
    </div>
    <div style="display:grid;gap:1rem;align-content:start">
      <div class="panel"><div class="person">${avatar(u.name || "?")}<div><b style="font-size:1.15rem">${esc(u.name)}</b><span class="sub">Student since ${fdate(u.createdAt)}</span></div></div>
        <dl class="kv"><dt>Mobile</dt><dd>${esc(prettyPhone(u.phone)) || "—"}</dd><dt>Email</dt><dd>${esc(u.email)} ${u.emailVerified ? `<span class="chip ok">${ic("check")}verified</span>` : `<span class="chip">not verified</span>`}</dd><dt>City</dt><dd>${esc(u.city || "—")}</dd><dt>Last lesson</dt><dd>${prog.last ? `${esc(S.courses.find(c => c.id === prog.last.cid)?.title || "")} · ${ftime(prog.last.at)}` : "—"}</dd></dl></div>
      <div class="panel"><div class="panel-head"><h2>Learning progress</h2></div><div class="hbars">${S.courses.map(c => { const p = courseProgress(c, prog); return `<div class="hbar"><div><span>${esc(c.title)}</span><span class="num muted">${p.n}/${p.total}</span></div><div class="track2"><i style="width:${p.pct}%"></i></div></div>`; }).join("")}</div></div>
    </div></div>`;
}
forms.grant = async f => {
  const [kind, itemId] = v(f, "item").split(":");
  const item = kind === "plan" ? S.plans.find(p => p.id === itemId) : S.courses.find(c => c.id === itemId);
  const months = v(f, "months") === "" ? (kind === "plan" ? item.months : Number(item.accessMonths || 0)) : Number(digits(v(f, "months")));
  if (kind === "plan" && !months) return setErr(f, "A plan needs at least 1 month.");
  try { await grantManual(f.dataset.uid, { kind, itemId, months, amount: Number(digits(v(f, "amount"))) || 0, method: v(f, "method") }); f.reset(); setErr(f, ""); toast("Access given."); }
  catch (e) { setErr(f, friendly(e)); }
};
actions.revoke = async b => { if (await confirmBox({ title: "Remove this course?", body: "The student can no longer watch its paid lessons.", ok: "Remove", danger: true })) { await revokeCourse(b.dataset.uid, b.dataset.cid); toast("Course removed."); } };
actions["end-all"] = async b => { if (await confirmBox({ title: "End this student's plan now?", body: "They lose access to paid lessons straight away.", ok: "End plan", danger: true })) { await setAccess(b.dataset.uid, { allUntil: Date.now() - 1000 }); toast("Plan ended."); } };
actions.block = async b => { const raw = S.adm.access[b.dataset.uid] || {}; await setAccess(b.dataset.uid, { blocked: !raw.blocked }); toast(raw.blocked ? "Student unblocked." : "Student blocked."); };

/* ---------- courses ---------- */
function courses() {
  return top("Courses", `${S.courses.length} courses · ${S.courses.reduce((a, c) => a + c.lessons.length, 0)} lessons · open a course to add lessons and videos`, `<button class="btn btn-primary btn-sm" data-action="new-course">${ic("plus")}New course</button>`) + `
    ${S.courses.some(c => c.sample) ? `<div class="notice wait" style="margin:0 0 1rem"><p>${ic("info")}${S.courses.filter(c => c.sample).length} sample course(s) are on the website and are labelled “Sample”. Edit and save a course to make it yours, or remove all sample courses at once.</p><button class="btn btn-ghost btn-sm" data-action="remove-samples">Remove sample courses</button></div>` : ""}
    ${S.courses.length ? `<div class="admin-courses">${S.courses.map((c, i) => `<div class="ac-row"><div class="ac-head"><span class="photo">${cover(c)}</span>
      <div style="min-width:0"><span class="hi">${esc(c.hi || "")}</span><h2 class="ac-title">${esc(c.title)}${c.sample ? ` <span class="sample-tag">Sample</span>` : ""}</h2><span class="muted num" style="font-size:.88rem">${c.lessons.length} lessons · ${c.isFree ? "Free course" : c.price > 0 ? `${inr(c.price)} alone · in all plans` : "In all plans"}${c.published ? "" : " · Hidden"}</span></div>
      <div class="acts"><button class="btn btn-ghost btn-sm" data-action="move-course" data-id="${esc(c.id)}" data-dir="-1" ${i ? "" : "disabled"} aria-label="Move up">↑</button><button class="btn btn-ghost btn-sm" data-action="move-course" data-id="${esc(c.id)}" data-dir="1" ${i < S.courses.length - 1 ? "" : "disabled"} aria-label="Move down">↓</button><label class="toggle"><input type="checkbox" data-change="publish" data-id="${esc(c.id)}" ${c.published ? "checked" : ""}>${c.published ? "On website" : "Hidden"}</label><a class="btn btn-primary btn-sm" href="#/admin/course/${esc(c.id)}">${ic("video")}Lessons & videos</a></div></div></div>`).join("")}</div>`
      : `<div class="empty-state">${ic("book")}<b>No courses yet</b><p>Create your first course, or load the starter content from the dashboard.</p><button class="btn btn-primary" data-action="new-course">${ic("plus")}New course</button></div>`}`;
}
actions["new-course"] = async () => {
  const r = await confirmBox({ title: "New course", ok: "Create", html: `<div class="field"><label for="nc-t">Course name</label><input class="input" id="nc-t" name="title" placeholder="e.g. South Indian Breakfast" maxlength="80"></div><div class="field"><label for="nc-h">Name in Hindi <span class="muted">(optional)</span></label><input class="input" id="nc-h" name="hi" placeholder="e.g. दक्षिण भारतीय नाश्ता" maxlength="80"></div>` });
  if (!r || !r.title?.trim()) return;
  const id = r.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) + "-" + rid().slice(0, 4);
  await saveCourse({ id, title: r.title.trim(), hi: (r.hi || "").trim(), level: "Beginner", blurb: "", about: "", cover: "", price: 0, accessMonths: 0, isFree: false, published: false, order: S.courses.length, lessons: [] });
  toast("Course created. Add lessons, then switch it on.");
  go(`#/admin/course/${id}`);
};
actions["move-course"] = async b => {
  const i = S.courses.findIndex(c => c.id === b.dataset.id), j = i + Number(b.dataset.dir);
  if (j < 0 || j >= S.courses.length) return;
  const list = [...S.courses]; [list[i], list[j]] = [list[j], list[i]];
  await Promise.all(list.map((c, k) => c.order !== k ? saveCourse({ ...c, order: k }) : null));
};
export const changes = {};
changes.publish = async el => { const c = S.courses.find(x => x.id === el.dataset.id); await saveCourse({ ...c, published: el.checked }); toast(el.checked ? "Course is on the website." : "Course hidden from the website."); };

function courseEditor(cid) {
  const c = S.courses.find(x => x.id === cid);
  if (!c) return top("Course", "") + `<div class="panel"><p class="empty">Course not found. <a href="#/admin/courses">Back</a></p></div>`;
  if (!ui.contents[cid]) { ui.contents[cid] = "loading"; Promise.all(c.lessons.map(l => adminContent(cid, l.id).then(x => [l.id, x]))).then(r => { ui.contents[cid] = Object.fromEntries(r); go(location.hash); }); }
  const cts = ui.contents[cid] === "loading" ? {} : ui.contents[cid];
  return top(esc(c.title), `<a href="#/admin/courses" class="text-link">${ic("back")} All courses</a>`, `<a class="btn btn-ghost btn-sm" href="#/course/${esc(c.id)}" target="_blank">${ic("eye")}Preview</a>`) + `
  <div class="ed-grid">
    <div style="display:grid;gap:1rem">
      <ol class="how-steps" aria-label="How to add a lesson">
        <li><span>1</span><b>Add a lesson</b><small>Title, length and video link</small></li>
        <li><span>2</span><b>Open it below</b><small>Add the recipe and notes</small></li>
        <li><span>3</span><b>Save lesson</b><small>It shows on the website at once</small></li>
      </ol>
      <div class="panel"><div class="panel-head"><h2>Lessons <span class="muted num" style="font-weight:600">(${c.lessons.length})</span></h2><button type="button" class="btn btn-ok btn-sm" data-action="go-add-lesson">${ic("plus")}Add lesson</button></div>
        ${ui.contents[cid] === "loading" ? `<div class="boot" style="min-height:100px"><div class="spinner"></div></div>` : ""}
        <div>${c.lessons.map((l, i) => lessonEditor(c, l, i, cts[l.id] || {})).join("") || `<p class="empty">No lessons yet. Add the first one below.</p>`}</div>
        <form class="form add-lesson" id="add-lesson" data-form="add-lesson" data-cid="${esc(c.id)}" novalidate><h3>${ic("plus")}Add a new lesson</h3>
          <div class="form-row"><div class="field"><label for="al-t">Lesson title</label><input class="input" id="al-t" name="t" placeholder="e.g. Dal Baati Churma" maxlength="120"></div><div class="field"><label for="al-d">Length (minutes)</label><input class="input num" id="al-d" name="dur" inputmode="numeric" placeholder="20"></div></div>
          <div class="field"><label for="al-v">Video link <span class="muted">(YouTube Unlisted, Google Drive or Vimeo; you can add it later)</span></label><input class="input" id="al-v" name="video" placeholder="https://youtu.be/…" data-vcheck="new" autocomplete="off"><span class="vcheck" id="vc-new">${videoStatus("")}</span></div>
          <label class="check"><input type="checkbox" name="free"> Free demo lesson (anyone can watch)</label>
          <p class="form-msg bad" data-err hidden></p><div><button class="btn btn-ok" type="submit">${ic("plus")}Add lesson</button></div></form>
      </div>
    </div>
    <div style="display:grid;gap:1rem;align-content:start">
      <form class="panel form" data-form="course" data-cid="${esc(c.id)}" novalidate><div class="panel-head"><h2>Course details</h2><label class="toggle"><input type="checkbox" name="published" ${c.published ? "checked" : ""}>On website</label></div>
        <div class="field"><label for="ce-title">Course name</label><input class="input" id="ce-title" name="title" value="${esc(c.title)}" maxlength="80"></div>
        <div class="field"><label for="ce-hi">Name in Hindi</label><input class="input" id="ce-hi" name="hi" value="${esc(c.hi || "")}" maxlength="80"></div>
        <div class="field"><label for="ce-blurb">One-line description</label><input class="input" id="ce-blurb" name="blurb" value="${esc(c.blurb || "")}" maxlength="200"></div>
        <div class="field"><label for="ce-about">Full description <span class="muted">(optional)</span></label><textarea class="textarea" id="ce-about" name="about" maxlength="3000">${esc(c.about || "")}</textarea></div>
        <div class="form-row"><div class="field"><label for="ce-level">Level</label><select class="select" id="ce-level" name="level">${["Beginner", "Intermediate", "Advanced", "All levels"].map(x => `<option ${c.level === x ? "selected" : ""}>${x}</option>`).join("")}</select></div>
          <div class="field"><span class="label">Cover</span><span class="photo" style="aspect-ratio:4/3;max-width:200px">${cover(c)}</span></div></div>
        <div class="field"><label>Cover image <span class="muted">(optional, landscape. Without one, a designed cover is shown)</span></label><div class="upload">${c.cover ? `<img class="thumb-prev" src="${esc(c.cover)}" alt="">` : ""}<input type="file" accept="image/*" data-upload="cover" data-cid="${esc(c.id)}" aria-label="Upload cover photo">${c.cover ? `<button type="button" class="btn btn-ghost btn-xs" data-action="clear-cover" data-cid="${esc(c.id)}">Remove</button>` : ""}<span class="bar-prog" hidden><i></i></span></div></div>
        <div style="border-top:1px dashed var(--line);padding-top:1rem;display:grid;gap:1rem"><b>Price</b>
          <label class="check"><input type="checkbox" name="isFree" ${c.isFree ? "checked" : ""}> Free course (every lesson open to everyone)</label>
          <div class="form-row"><div class="field"><label for="ce-price">Sell alone for (₹)</label><input class="input num" id="ce-price" name="price" inputmode="numeric" value="${c.price || ""}" placeholder="0 = only in plans"></div>
            <div class="field"><label for="ce-months">Access (months)</label><input class="input num" id="ce-months" name="accessMonths" inputmode="numeric" value="${c.accessMonths || ""}" placeholder="0 = lifetime"></div></div>
          <span class="hint">Every plan always opens every course. A price here also lets students buy just this course.</span></div>
        <p class="form-msg bad" data-err hidden></p>
        <div style="display:flex;gap:.5rem;flex-wrap:wrap;justify-content:space-between"><button class="btn btn-primary" type="submit">${ic("check")}Save course</button><button type="button" class="btn btn-bad btn-sm" data-action="delete-course" data-cid="${esc(c.id)}">${ic("trash")}Delete course</button></div>
      </form>
    </div>
  </div>`;
}
function videoStatus(url) {
  url = (url || "").trim();
  if (!url) return `<span class="muted">${ic("video")}No video yet. Students see "video is being uploaded".</span>`;
  const src = videoSource(url);
  if (!src) return `<span class="bad">${ic("x")}This link won't play. Use a YouTube, Google Drive or Vimeo link.</span>`;
  const kind = /youtu/.test(url) ? "YouTube video" : /drive\.google/.test(url) ? "Google Drive video (sharing must be “Anyone with the link”)" : /vimeo/.test(url) ? "Vimeo video" : "Video file link";
  return `<span class="ok">${ic("check")}${kind}. It will play on the website after you save.</span>`;
}
export const vcheck = el => { const out = document.getElementById("vc-" + el.dataset.vcheck); if (out) out.innerHTML = videoStatus(el.value); };
function lessonEditor(c, l, i, ct) {
  const open = ui.openLesson === `${c.id}/${l.id}`;
  const move = `<span class="le-move"><button type="button" class="btn btn-ghost btn-xs" data-action="move-lesson" data-cid="${esc(c.id)}" data-lid="${esc(l.id)}" data-dir="-1" ${i ? "" : "disabled"} aria-label="Move ${esc(l.t)} up">↑</button><button type="button" class="btn btn-ghost btn-xs" data-action="move-lesson" data-cid="${esc(c.id)}" data-lid="${esc(l.id)}" data-dir="1" ${i < c.lessons.length - 1 ? "" : "disabled"} aria-label="Move ${esc(l.t)} down">↓</button></span>`;
  return `<div class="lesson-ed-wrap"><details class="lesson-ed" ${open ? "open" : ""} data-toggle-lesson="${esc(c.id)}/${esc(l.id)}"><summary><span class="idx num">${i + 1}</span><span style="min-width:0"><b style="display:block">${esc(l.t)}</b><span class="muted num" style="font-size:.84rem">${l.dur || 0} min${l.free ? " · free demo" : ""} · ${ct.video ? "video added" : "no video yet"}${(ct.ing || []).length ? " · recipe" : ""}</span></span></summary>
    <form class="lbody form" data-form="lesson" data-cid="${esc(c.id)}" data-lid="${esc(l.id)}" novalidate>
      <div class="form-row"><div class="field"><label for="le-t-${l.id}">Title</label><input class="input" id="le-t-${l.id}" name="t" value="${esc(l.t)}" maxlength="120"></div><div class="field"><label for="le-d-${l.id}">Length (minutes)</label><input class="input num" id="le-d-${l.id}" name="dur" inputmode="numeric" value="${l.dur || ""}"></div></div>
      <label class="check"><input type="checkbox" name="free" ${l.free ? "checked" : ""}> Free demo lesson (anyone can watch)</label>
      <div class="field"><label for="le-v-${l.id}">Video link</label><input class="input" id="le-v-${l.id}" name="video" value="${esc(ct.video || "")}" placeholder="Paste a YouTube, Google Drive or Vimeo link" data-vcheck="${esc(l.id)}" autocomplete="off">
        <span class="vcheck" id="vc-${esc(l.id)}">${videoStatus(ct.video)}</span>
        ${storageAvailable() ? `<span class="hint">Or upload the video file:</span><div class="upload"><input type="file" accept="video/*" data-upload="video" data-cid="${esc(c.id)}" data-lid="${esc(l.id)}" aria-label="Upload video file"><span class="bar-prog" hidden><i></i></span><span class="muted num" data-pct></span></div>`
          : `<details class="vhelp"><summary>${ic("info")}How to add a video (free)</summary><ol>
              <li><b>YouTube (best):</b> open the YouTube app → <b>+</b> → Upload video → set <b>Visibility: Unlisted</b> → Upload.</li>
              <li>Open the video → <b>Share</b> → <b>Copy link</b>.</li>
              <li>Paste the link above and press <b>Save lesson</b>. Unlisted videos don't show on YouTube search; only people with the link can watch.</li>
              <li><b>Google Drive also works:</b> upload → Share → General access: <b>Anyone with the link</b> → Copy link.</li>
            </ol><p class="hint">Direct file upload from this panel needs paid cloud storage (Firebase Blaze or Cloudflare R2). Ask your developer if you want it.</p></details>`}</div>
      <div class="form-row"><div class="field"><label for="le-dish-${l.id}">Recipe name</label><input class="input" id="le-dish-${l.id}" name="dish" value="${esc(ct.dish || "")}" maxlength="80"></div><div class="field"><label for="le-sv-${l.id}">Serves / makes</label><input class="input" id="le-sv-${l.id}" name="serves" value="${esc(ct.serves || "")}" maxlength="60" placeholder="Serves 4"></div></div>
      <div class="field"><label for="le-ing-${l.id}">Ingredients <span class="muted">(one per line: quantity | item)</span></label><textarea class="textarea mono" id="le-ing-${l.id}" name="ing" placeholder="250 g | Gehun ka atta">${esc((ct.ing || []).map(x => `${x.q} | ${x.n}`).join("\n"))}</textarea></div>
      <div class="field"><label for="le-st-${l.id}">Method <span class="muted">(one step per line)</span></label><textarea class="textarea" id="le-st-${l.id}" name="steps">${esc((ct.steps || []).join("\n"))}</textarea></div>
      <div class="field"><label for="le-n-${l.id}">Chef's notes <span class="muted">(optional)</span></label><textarea class="textarea" id="le-n-${l.id}" name="notes">${esc(ct.notes || "")}</textarea></div>
      <p class="form-msg bad" data-err hidden></p>
      <div style="display:flex;gap:.5rem;justify-content:space-between;flex-wrap:wrap"><button class="btn btn-primary btn-sm" type="submit">${ic("check")}Save lesson</button><button type="button" class="btn btn-bad btn-sm" data-action="delete-lesson" data-cid="${esc(c.id)}" data-lid="${esc(l.id)}">${ic("trash")}Delete lesson</button></div>
    </form></details>${move}</div>`;
}
export const toggles = { lesson: (key, open) => { if (open) ui.openLesson = key; else if (ui.openLesson === key) ui.openLesson = null; } };
forms.course = async f => {
  const c = S.courses.find(x => x.id === f.dataset.cid);
  if (!v(f, "title")) return setErr(f, "Give the course a name.");
  const price = Number(digits(v(f, "price"))) || 0;
  try {
    await saveCourse({ ...c, title: v(f, "title"), hi: v(f, "hi"), blurb: v(f, "blurb"), about: v(f, "about"), level: v(f, "level"), sample: false, isFree: f.elements.isFree.checked, price, accessMonths: Number(digits(v(f, "accessMonths"))) || 0, published: f.elements.published.checked });
    setErr(f, ""); toast("Course saved.");
  } catch (e) { setErr(f, friendly(e)); }
};
forms["add-lesson"] = async f => {
  const c = S.courses.find(x => x.id === f.dataset.cid);
  if (!v(f, "t")) return setErr(f, "Give the lesson a title.");
  const l = { id: "l" + rid().slice(0, 6), t: v(f, "t"), dur: Math.min(600, Number(digits(v(f, "dur"))) || 0), free: f.elements.free.checked };
  const video = v(f, "video");
  if (video && !videoSource(video)) return setErr(f, "This video link won't play. Use a YouTube, Google Drive or Vimeo link, or leave it empty for now.");
  try {
    await saveCourse({ ...c, lessons: [...c.lessons, l] });
    if (video) await saveContent(c.id, l.id, { video });
    if (ui.contents[c.id] && ui.contents[c.id] !== "loading") ui.contents[c.id][l.id] = video ? { video } : {};
    ui.openLesson = `${c.id}/${l.id}`; f.reset(); setErr(f, "");
    toast(video ? "Lesson added with its video. Add the recipe below if you like." : "Lesson added. Add its video link and recipe below.");
  }
  catch (e) { setErr(f, friendly(e)); }
};
forms.lesson = async f => {
  const c = S.courses.find(x => x.id === f.dataset.cid), lid = f.dataset.lid;
  if (!v(f, "t")) return setErr(f, "Give the lesson a title.");
  const video = v(f, "video");
  if (video && !/^https:\/\//.test(video)) return setErr(f, "The video link must start with https://");
  const ing = v(f, "ing").split("\n").map(x => x.trim()).filter(Boolean).map(x => { const [q, ...n] = x.split("|"); return n.length ? { q: q.trim(), n: n.join("|").trim() } : { q: "", n: q.trim() }; });
  const content = { video, dish: v(f, "dish"), serves: v(f, "serves"), ing, steps: v(f, "steps").split("\n").map(x => x.trim()).filter(Boolean), notes: v(f, "notes") };
  try {
    const lessons = c.lessons.map(l => l.id === lid ? { ...l, t: v(f, "t"), dur: Math.min(600, Number(digits(v(f, "dur"))) || 0), free: f.elements.free.checked } : l);
    await saveCourse({ ...c, lessons });
    await saveContent(c.id, lid, { ...content, free: !!(f.elements.free.checked || c.isFree) });
    if (ui.contents[c.id] && ui.contents[c.id] !== "loading") ui.contents[c.id][lid] = content;
    setErr(f, ""); toast("Lesson saved.");
  } catch (e) { setErr(f, friendly(e)); }
};
actions["move-lesson"] = async b => {
  const c = S.courses.find(x => x.id === b.dataset.cid), i = c.lessons.findIndex(l => l.id === b.dataset.lid), j = i + Number(b.dataset.dir);
  if (j < 0 || j >= c.lessons.length) return;
  const lessons = [...c.lessons]; [lessons[i], lessons[j]] = [lessons[j], lessons[i]];
  await saveCourse({ ...c, lessons });
};
actions["delete-lesson"] = async b => {
  const c = S.courses.find(x => x.id === b.dataset.cid), l = c.lessons.find(x => x.id === b.dataset.lid);
  if (!(await confirmBox({ title: `Delete “${l.t}”?`, body: "The lesson, its video link and recipe are removed. Students' progress on it is dropped.", ok: "Delete", danger: true }))) return;
  await saveCourse({ ...c, lessons: c.lessons.filter(x => x.id !== l.id) });
  await deleteLessonContent(c.id, l.id);
  toast("Lesson deleted.");
};
actions["delete-course"] = async b => {
  const c = S.courses.find(x => x.id === b.dataset.cid);
  const r = await confirmBox({ title: `Delete ${c.title}?`, body: "The course and all its lessons are removed from the website. Students who bought only this course lose it. This can't be undone.", ok: "Delete course", danger: true, html: `<div class="field"><label for="dc-c">Type DELETE to confirm</label><input class="input" id="dc-c" name="confirm" autocomplete="off"></div>` });
  if (!r || r.confirm !== "DELETE") return r && toast("Type DELETE to confirm.", "bad");
  await deleteCourse(c); toast("Course deleted."); go("#/admin/courses");
};
actions["clear-cover"] = async b => { const c = S.courses.find(x => x.id === b.dataset.cid); await saveCourse({ ...c, cover: "" }); toast("Cover removed."); };
export const uploads = {
  async cover(input) {
    const c = S.courses.find(x => x.id === input.dataset.cid), file = input.files[0]; if (!file) return;
    const bar = input.parentElement.querySelector(".bar-prog"); bar.hidden = false;
    try { const url = await saveImage(`public/courses/${c.id}-${Date.now()}.jpg`, file, p => bar.firstElementChild.style.width = Math.round(p * 100) + "%", 900); await saveCourse({ ...c, cover: url }); toast("Cover photo uploaded."); }
    catch (e) { toast(friendly(e), "bad"); bar.hidden = true; }
  },
  async video(input) {
    const file = input.files[0]; if (!file) return;
    const { cid, lid } = input.dataset;
    const wrap = input.parentElement, bar = wrap.querySelector(".bar-prog"), pct = wrap.querySelector("[data-pct]");
    bar.hidden = false; input.disabled = true;
    try {
      if (!storageAvailable()) throw new Error("Video file upload needs Firebase Storage (Blaze plan). Upload the video to YouTube as Unlisted and paste its link above.");
      const url = await uploadFile(`videos/${cid}/${lid}/${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}`, file, p => { bar.firstElementChild.style.width = Math.round(p * 100) + "%"; pct.textContent = Math.round(p * 100) + "%"; });
      await saveContent(cid, lid, { video: url });
      const field = document.getElementById(`le-v-${lid}`); if (field) field.value = url;
      if (ui.contents[cid] && ui.contents[cid] !== "loading") ui.contents[cid][lid] = { ...(ui.contents[cid][lid] || {}), video: url };
      pct.textContent = "Uploaded"; toast("Video uploaded and saved.");
    } catch (e) { toast(/storage\/(unknown|object-not-found|bucket-not-found|unauthorized)/.test(e.code || "") ? "Video file upload needs Firebase Storage (Blaze plan). Upload the video to YouTube as Unlisted and paste its link above." : friendly(e), "bad"); pct.textContent = ""; bar.hidden = true; input.value = ""; }
    input.disabled = false;
  },
  async chef(input) { const url = await upImg(input, "chef"); if (url) { await saveSettings({ chef: { ...S.settings.chef, photo: url } }); toast("Chef photo updated."); } },
  async logo(input) { const url = await upImg(input, "logo", 400); if (url) { await saveSettings({ logo: url }); toast("Logo updated."); } },
  async gallery(input) {
    const room = Math.max(0, 12 - (S.settings.gallery || []).length);
    if (!room) return toast("The gallery holds 12 photos. Remove one to add another.", "bad");
    const files = [...input.files].slice(0, room); const urls = [];
    for (const f of files) { const one = { files: [f], parentElement: input.parentElement }; const u = await upImg(one, "gallery"); if (u) urls.push(u); }
    if (urls.length) { await saveSettings({ gallery: [...(S.settings.gallery || []), ...urls] }); toast(`${urls.length} photo(s) added.`); }
  },
  async review(input) { const url = await upImg(input, "reviews", 300); if (url) { const f = input.closest("form"); f.elements.photo.value = url; toast("Photo ready. Save the review."); } }
};
async function upImg(input, folder, max = 1400) {
  const file = input.files[0]; if (!file) return "";
  const bar = input.parentElement?.querySelector?.(".bar-prog"); if (bar) bar.hidden = false;
  try { return await saveImage(`public/${folder}/${Date.now()}-${rid()}.jpg`, file, p => bar && (bar.firstElementChild.style.width = Math.round(p * 100) + "%"), Math.min(max, folder === "gallery" ? 700 : 800)); }
  catch (e) { toast(friendly(e), "bad"); return ""; } finally { if (bar) setTimeout(() => bar.hidden = true, 600); }
}

/* ---------- plans ---------- */
function plans() {
  const mo = S.plans.find(p => p.months === 1);
  return top("Fees & plans", "Every plan opens all courses for its period. Prices show on the website and checkout.", `<button class="btn btn-primary btn-sm" data-action="new-plan">${ic("plus")}New plan</button>`) + `
    <div class="plan-edit">${S.plans.map(p => { const flag = mo && p.months > 1 && p.price >= mo.price * p.months; return `<form class="panel form" data-form="plan" data-id="${esc(p.id)}" novalidate>
      <div class="pe-head"><div><span style=";font-size:.76rem;letter-spacing:.12em;text-transform:uppercase">${esc(p.name)}</span><b class="num">${inr(p.price)}</b></div><label class="toggle"><input type="checkbox" name="active" ${p.active !== false ? "checked" : ""}>On sale</label></div>
      <div class="form-row"><div class="field"><label for="pl-name-${esc(p.id)}">Plan name</label><input class="input" id="pl-name-${esc(p.id)}" name="name" value="${esc(p.name)}" maxlength="40"></div><div class="field"><label for="pl-hi-${esc(p.id)}">Name in Hindi</label><input class="input" id="pl-hi-${esc(p.id)}" name="hi" value="${esc(p.hi || "")}" maxlength="40"></div></div>
      <div class="form-row"><div class="field"><label for="pl-price-${esc(p.id)}">Fee (₹)</label><input class="input num" id="pl-price-${esc(p.id)}" name="price" inputmode="numeric" value="${p.price}"></div><div class="field"><label for="pl-months-${esc(p.id)}">Access (months)</label><input class="input num" id="pl-months-${esc(p.id)}" name="months" inputmode="numeric" value="${p.months}"></div></div>
      <p class="per-month">Works out to <b class="num">${inr(Math.round(p.price / Math.max(1, p.months)))}</b> per month</p>
      ${flag ? `<p class="flag">${ic("info")}<span>${p.months} × ${inr(mo.price)} monthly = ${inr(mo.price * p.months)}, so this plan costs ${inr(p.price - mo.price * p.months)} more than paying monthly. Consider a lower fee or an extra benefit.</span></p>` : ""}
      <div class="field"><label for="pl-tag-${esc(p.id)}">Badge <span class="muted">(optional, e.g. Best value)</span></label><input class="input" id="pl-tag-${esc(p.id)}" name="tag" value="${esc(p.tag || "")}" maxlength="24"></div>
      <div class="field"><label for="pl-ft-${esc(p.id)}">What's included <span class="muted">(one per line)</span></label><textarea class="textarea" id="pl-ft-${esc(p.id)}" name="features">${esc((p.features || []).join("\n"))}</textarea></div>
      <p class="form-msg bad" data-err hidden></p>
      <div style="display:flex;justify-content:space-between;gap:.5rem;flex-wrap:wrap"><button class="btn btn-primary btn-sm" type="submit">${ic("check")}Save plan</button><button type="button" class="btn btn-bad btn-sm" data-action="delete-plan" data-id="${esc(p.id)}">${ic("trash")}Delete</button></div>
    </form>`; }).join("")}</div>
    ${!S.plans.length ? `<div class="empty-state">${ic("tag")}<b>No plans yet</b><p>Add a plan so students can join.</p></div>` : ""}`;
}
forms.plan = async f => {
  const p = S.plans.find(x => x.id === f.dataset.id);
  const price = Number(digits(v(f, "price"))), months = Number(digits(v(f, "months")));
  if (!v(f, "name") || !price || !months) return setErr(f, "Each plan needs a name, a fee and the number of months.");
  try { await savePlan({ ...p, name: v(f, "name"), hi: v(f, "hi"), price, months, tag: v(f, "tag"), active: f.elements.active.checked, features: v(f, "features").split("\n").map(x => x.trim()).filter(Boolean) }); setErr(f, ""); toast("Plan saved. The website shows the new fee."); }
  catch (e) { setErr(f, friendly(e)); }
};
actions["new-plan"] = async () => { await savePlan({ name: "New plan", hi: "", price: 999, months: 1, tag: "", active: false, order: S.plans.length, features: ["All video classes", "Recipe notes with every lesson"] }); toast("Plan added. Fill it in and switch it on."); };
actions["delete-plan"] = async b => { if (await confirmBox({ title: "Delete this plan?", body: "Students who already bought it keep their access.", ok: "Delete", danger: true })) { await deletePlan(b.dataset.id); toast("Plan deleted."); } };

/* ---------- reports ---------- */
function reports() {
  const now = new Date();
  const from = ui.from || new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const to = ui.to || now.toISOString().slice(0, 10);
  const t0 = new Date(from + "T00:00:00").getTime(), t1 = new Date(to + "T23:59:59").getTime();
  const inRange = S.adm.payments.filter(p => isPaid(p) && p.createdAt >= t0 && p.createdAt <= t1);
  const total = inRange.reduce((a, p) => a + p.amount, 0);
  const byItem = {}; inRange.forEach(p => { byItem[p.itemName] = byItem[p.itemName] || { n: 0, v: 0 }; byItem[p.itemName].n++; byItem[p.itemName].v += p.amount; });
  const byMethod = {}; inRange.forEach(p => { const m = methodName(p.method); byMethod[m] = (byMethod[m] || 0) + p.amount; });
  const newStu = S.adm.users.filter(u => u.createdAt >= t0 && u.createdAt <= t1).length;
  const months = []; for (let i = 11; i >= 0; i--) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); const k = monthKey(d); months.push({ label: d.toLocaleString("en-IN", { month: "short" }), v: S.adm.payments.filter(p => isPaid(p) && monthKey(p.createdAt) === k).reduce((a, p) => a + p.amount, 0) }); }
  return top("Reports", "Fees, sales and students for any period") + `
    <form class="toolbar" data-form="range" novalidate><div class="range"><label for="rp-from" class="muted" style="font-weight:700">From</label><input class="input" type="date" id="rp-from" name="from" value="${from}"><label for="rp-to" class="muted" style="font-weight:700">to</label><input class="input" type="date" id="rp-to" name="to" value="${to}"><button class="btn btn-ghost btn-sm" type="submit">Show</button></div>
      <div style="display:flex;gap:.5rem;flex-wrap:wrap"><button type="button" class="btn btn-ghost btn-sm" data-action="export-payments" data-from="${t0}" data-to="${t1}">${ic("note")}Payments CSV</button><button type="button" class="btn btn-ghost btn-sm" data-action="export-students">${ic("note")}Students CSV</button></div></form>
    <div class="kpis">
      ${kpi("Fees collected", "rupee", inr(total), `${fdate(t0)} – ${fdate(t1)}`, "")}
      ${kpi("Successful payments", "check", inRange.length, inRange.length ? `average ${inr(Math.round(total / inRange.length))}` : "none in this period", "")}
      ${kpi("New students", "users", newStu, "signed up in this period", "")}
      ${kpi("Active members now", "star", S.adm.users.filter(u => stuStatus(u.id).key === "active").length, "can watch today", "--kb:var(--surface-2);--kc:var(--ink-soft)")}
    </div>
    <div class="grid-a"><div class="panel chart"><div class="panel-head"><h2>Fees by month</h2><span class="chip">Last 12 months</span></div>${barChart(months, 260)}</div>
      <div class="panel"><div class="panel-head"><h2>By payment method</h2></div><div class="hbars">${Object.entries(byMethod).map(([m, val]) => `<div class="hbar" ><div><span>${esc(m)}</span><span class="num muted">${inr(val)}</span></div><div class="track2"><i style="width:${Math.round(val / (total || 1) * 100)}%"></i></div></div>`).join("") || `<p class="empty">No payments in this period.</p>`}</div></div></div>
    <div class="panel" style="margin-top:1rem"><div class="panel-head"><h2>Sales by plan / course</h2></div>${Object.keys(byItem).length ? `<div class="table-wrap" tabindex="0" role="region" aria-label="Table"><table><thead><tr><th>Plan or course</th><th class="r">Sold</th><th class="r">Amount</th></tr></thead><tbody>${Object.entries(byItem).sort((a, b) => b[1].v - a[1].v).map(([k, x]) => `<tr><td><b>${esc(k)}</b></td><td class="r num">${x.n}</td><td class="r num"><b>${inr(x.v)}</b></td></tr>`).join("")}</tbody></table></div>` : `<p class="empty">No sales in this period.</p>`}</div>`;
}
forms.range = f => { ui.from = v(f, "from"); ui.to = v(f, "to"); go(location.hash); };
actions["export-payments"] = b => {
  const t0 = Number(b.dataset.from), t1 = Number(b.dataset.to);
  const rows = S.adm.payments.filter(p => p.status !== "created" && p.createdAt >= t0 && p.createdAt <= t1);
  downloadCSV(`payments-${new Date(t0).toISOString().slice(0, 10)}-to-${new Date(t1).toISOString().slice(0, 10)}.csv`, [["Date", "Student", "Mobile", "Email", "For", "Amount", "Method", "Reference", "Status", "Note"], ...rows.map(p => [ftime(p.createdAt), p.name, p.phone, p.email, p.itemName, p.amount, methodName(p.method), p.utr || p.razorpay?.paymentId || p.id, p.status, p.note || ""])]);
};

/* ---------- enquiries ---------- */
function enquiries() {
  const list = S.adm.enquiries;
  return top("Enquiries", "Messages from the website's contact form") + (list.length ? `<div class="panel">${list.map(e => `<div class="eq-card">${avatar(e.name || "?")}<div style="min-width:0"><b>${esc(e.name)}</b> <span class="chip dot ${e.status === "new" ? "wait" : "ok"}" style="margin-left:.3rem">${e.status === "new" ? "New" : "Contacted"}</span>${e.autoCall ? ` <span class="chip ${e.autoCall === "answered" ? "ok" : ["placed", "morning", "retry"].includes(e.autoCall) ? "info" : "wait"}" title="Automatic call-back">${ic("phone")}${esc(e.autoCallNote || (e.autoCall === "placed" ? "AI call placed" : e.autoCall))}</span>` : ""}<div class="muted num" style="font-size:.85rem;font-weight:600">${esc(prettyPhone(e.phone))} · ${ftime(e.createdAt)}</div>${e.msg ? `<div class="msg">${esc(e.msg)}</div>` : ""}</div>
      <div class="acts"><a class="btn btn-outline btn-sm" href="${telTo(e.phone)}">${ic("phone")}Call</a><a class="btn btn-sm wa" href="${waTo(e.phone, `Namaste ${e.name}, this is ${S.settings.name}. `)}" target="_blank" rel="noopener">${ic("chat")}WhatsApp</a>${adminCallReady() ? `<button class="btn btn-ok btn-sm" data-action="eq-ai-call" data-id="${e.id}">${ic("phone")}AI call now</button>` : ""}${e.status === "new" ? `<button class="btn btn-ghost btn-sm" data-action="eq-done" data-id="${e.id}">${ic("check")}Mark contacted</button>` : ""}<button class="btn btn-bad btn-sm" data-action="eq-del" data-id="${e.id}" aria-label="Delete enquiry">${ic("trash")}</button></div></div>`).join("")}</div>`
    : `<div class="empty-state">${ic("chat")}<b>No enquiries yet</b><p>Messages from the website's contact form show up here.</p></div>`);
}
actions["eq-done"] = async b => { await setEnquiry(b.dataset.id, "contacted"); toast("Marked as contacted."); };
actions["eq-ai-call"] = async b => {
  b.disabled = true; const label = b.innerHTML; b.textContent = "Calling…";
  const r = await adminCallNow(b.dataset.id);
  b.disabled = false; b.innerHTML = label;
  toast(r.message, r.ok ? "ok" : "bad");
};
actions["eq-del"] = async b => { if (await confirmBox({ title: "Delete this enquiry?", ok: "Delete", danger: true })) await deleteEnquiry(b.dataset.id); };

/* ---------- notifications ---------- */
function notify() {
  return top("Notifications", "Send news to all students or to one student. They see it in their account.") + `
    <div class="ed-grid"><form class="panel form" data-form="broadcast" novalidate><h2 style="font-size:1.2rem">New message</h2>
      <div class="field"><label for="bc-to">Send to</label><select class="select" id="bc-to" name="to"><option value="all">All students</option>${S.adm.users.map(u => `<option value="${esc(u.id)}">${esc(u.name)} · ${esc(prettyPhone(u.phone) || u.email)}</option>`).join("")}</select></div>
      <div class="field"><label for="bc-title">Title</label><input class="input" id="bc-title" name="title" maxlength="80" placeholder="e.g. New course: Ghevar special"></div>
      <div class="field"><label for="bc-body">Message</label><textarea class="textarea" id="bc-body" name="body" maxlength="500" placeholder="A new festival sweets course is live. Watch it now!"></textarea></div>
      <p class="form-msg bad" data-err hidden></p><div><button class="btn btn-primary" type="submit">${ic("bell")}Send</button></div></form>
    <div class="panel"><div class="panel-head"><h2>Sent</h2></div>${S.adm.notifications.length ? `<div class="list">${S.adm.notifications.map(n => `<div class="list-row"><div style="min-width:0"><b>${esc(n.title)}</b><small>${n.to === "all" ? "All students" : esc(user(n.to).name || "One student")} · ${ftime(n.createdAt)}</small><p class="muted" style="font-size:.9rem">${esc(n.body)}</p></div><button class="btn btn-bad btn-xs" data-action="note-del" data-id="${n.id}" aria-label="Delete">${ic("trash")}</button></div>`).join("")}</div>` : `<p class="empty">Nothing sent yet.</p>`}</div></div>`;
}
forms.broadcast = async f => {
  if (!v(f, "title") || !v(f, "body")) return setErr(f, "Write a title and a message.");
  try { await broadcast(v(f, "title"), v(f, "body"), v(f, "to")); f.reset(); setErr(f, ""); toast("Sent."); } catch (e) { setErr(f, friendly(e)); }
};
actions["note-del"] = async b => { await deleteNote(b.dataset.id); };

/* ---------- website settings ---------- */
function website() {
  const s = S.settings, ch = s.chef || {}, so = s.socials || {};
  const f = (name, label, val, extra = "") => `<div class="field"><label for="ws-${name}">${label}</label><input class="input" id="ws-${name}" name="${name}" value="${esc(val || "")}" ${extra}></div>`;
  return top("Website", "Text, photos, contact details and payment settings") + `
    <div class="ed-grid"><div style="display:grid;gap:1rem">
      <form class="panel form set-sec" data-form="site" novalidate><h2>${ic("hat")}Academy & home page</h2>
        <div class="form-row">${f("name", "Academy name", s.name, 'maxlength="60"')}${f("hi", "Name in Hindi", s.hi, 'maxlength="60"')}</div>
        <div class="form-row">${f("tagline", "Tagline", s.tagline, 'maxlength="40"')}${f("announcement", "Announcement bar <span class='muted'>(optional)</span>", s.announcement, 'maxlength="140" placeholder="e.g. Diwali offer: 6 months at ₹4,999"')}</div>
        ${f("headline", "Main headline", s.headline, 'maxlength="90"')}
        ${f("hiLine", "Hindi line under the headline", s.hiLine, 'maxlength="60"')}
        <div class="field"><label for="ws-heroText">Introduction</label><textarea class="textarea" id="ws-heroText" name="heroText" maxlength="300">${esc(s.heroText)}</textarea></div>
        <div class="field"><label for="ws-about">About the academy</label><textarea class="textarea" id="ws-about" name="about" maxlength="1500">${esc(s.about)}</textarea><span class="hint">Shown in the About section of the home page.</span></div>
        <div class="field"><label>Logo <span class="muted">(square image)</span></label><div class="upload">${s.logo ? `<img class="thumb-prev" style="width:56px;aspect-ratio:1" src="${esc(s.logo)}" alt="">` : ""}<input type="file" accept="image/*" data-upload="logo" aria-label="Upload logo"><span class="bar-prog" hidden><i></i></span></div></div>
        <label class="check"><input type="checkbox" name="certificates" ${s.certificates !== false ? "checked" : ""}> Give certificates when a student finishes a course</label>
        <p class="form-msg bad" data-err hidden></p><div><button class="btn btn-primary" type="submit">${ic("check")}Save</button></div></form>
      <form class="panel form set-sec" data-form="contact" novalidate><h2>${ic("phone")}Contact</h2>
        <div class="form-row">${f("phone", "Phone", s.phone, 'inputmode="tel"')}${f("whatsapp", "WhatsApp number (with 91)", s.whatsapp, 'inputmode="tel"')}</div>
        <div class="form-row">${f("email", "Email", s.email, 'type="email"')}${f("timings", "Class timings", s.timings)}</div>
        <div class="field"><label for="ws-address">Address</label><textarea class="textarea" id="ws-address" name="address" maxlength="300" style="min-height:70px">${esc(s.address)}</textarea></div>
        ${f("mapLink", "Google Maps link", s.mapLink, 'placeholder="https://maps.app.goo.gl/..."')}
        <div class="form-row">${f("instagram", "Instagram link", so.instagram)}${f("youtube", "YouTube link", so.youtube)}</div>${f("facebook", "Facebook link", so.facebook)}
        <p class="form-msg bad" data-err hidden></p><div><button class="btn btn-primary" type="submit">${ic("check")}Save</button></div></form>
      <form class="panel form set-sec" data-form="faqs" novalidate><h2>${ic("info")}Questions (FAQ)</h2>
        <div class="field"><label for="ws-faqs">One question per block: question on the first line, answer below, blank line between blocks</label><textarea class="textarea" id="ws-faqs" name="faqs" style="min-height:260px">${esc((s.faqs || []).map(x => `${x.q}\n${x.a}`).join("\n\n"))}</textarea></div>
        <p class="form-msg bad" data-err hidden></p><div><button class="btn btn-primary" type="submit">${ic("check")}Save</button></div></form>
    </div>
    <div style="display:grid;gap:1rem;align-content:start">
      <form class="panel form set-sec" data-form="pay" novalidate><h2>${ic("qr")}Payments</h2>
        <div class="notice ${S.gateway?.enabled ? "good" : "wait"}" style="margin:0"><p>${ic(S.gateway?.enabled ? "check" : "info")}${S.gateway === null ? "Checking online payments…" : S.gateway.enabled ? "Online payments (Razorpay) are ON. Access opens automatically after payment." : "Online payments (Razorpay) are OFF — they need the Firebase Blaze plan and Razorpay keys. Students pay by UPI QR and you approve them in Payments, so fill in the UPI ID below."}</p></div>
        <div class="form-row">${f("upi", "UPI ID for direct payments", s.upi, 'placeholder="yourname@okaxis"')}${f("payee", "Name on the UPI account", s.payee)}</div>
        <span class="hint">With a UPI ID, students can also scan a QR and pay you directly. You approve those in Payments. Leave empty to hide this option.</span>
        ${s.otpUrl ? `<label class="check"><input type="checkbox" name="otpOn" ${s.otpOn !== false ? "checked" : ""}> Students must verify their email with a 6-digit code before paying</label><span class="hint">Codes are emailed by the OTP server. Switch this off only if emails stop arriving.</span>`
          : `<span class="hint">${ic("info")} Email OTP (6-digit code) is not switched on yet.</span>`}
        ${s.callbackReady ? `<label class="check"><input type="checkbox" name="callbackOn" ${s.callbackOn !== false ? "checked" : ""}> Call visitors back automatically within a minute when they fill the call-back form</label><span class="hint">An AI voice assistant (OmniDimension) calls between 9 am and 9 pm, one call per number every 6 hours, up to 20 calls a day. Each call uses OmniDimension balance.</span>` : ""}
        <p class="form-msg bad" data-err hidden></p><div><button class="btn btn-primary" type="submit">${ic("check")}Save</button></div></form>
      <form class="panel form set-sec" data-form="chef" novalidate><h2>${ic("hat")}Chef / About</h2>
        <div class="upload">${ch.photo ? `<img class="thumb-prev" style="width:80px;aspect-ratio:4/5" src="${esc(ch.photo)}" alt="">` : ""}<input type="file" accept="image/*" data-upload="chef" aria-label="Upload chef photo"><span class="bar-prog" hidden><i></i></span></div>
        <div class="form-row">${f("chefName", "Chef's name", ch.name)}${f("chefYears", "Years of experience", ch.years, 'inputmode="numeric"')}</div>
        ${f("chefTitle", "Title (e.g. Founder & Head Chef)", ch.title)}
        <div class="field"><label for="ws-bio">About the chef</label><textarea class="textarea" id="ws-bio" name="bio" maxlength="1500">${esc(ch.bio)}</textarea></div>
        <span class="hint">The “Meet your chef” section shows on the home page once the chef's name is filled in.</span>
        <p class="form-msg bad" data-err hidden></p><div><button class="btn btn-primary" type="submit">${ic("check")}Save</button></div></form>
      <div class="panel set-sec"><h2>${ic("eye")}Photo gallery</h2>
        <div class="gal-ed">${(s.gallery || []).map((g, i) => `<figure><img src="${esc(g)}" alt=""><button class="btn btn-bad btn-xs" data-action="gal-del" data-i="${i}" aria-label="Remove photo">${ic("x")}</button></figure>`).join("")}</div>
        <div class="upload"><input type="file" accept="image/*" multiple data-upload="gallery" aria-label="Add gallery photos"><span class="bar-prog" hidden><i></i></span></div></div>
      <div class="panel set-sec"><h2>${ic("star")}Student reviews</h2>
        ${S.reviews.map(r => `<div class="list-row"><div><b>${esc(r.name)}</b> <span class="muted">${esc(r.city || "")} ${r.rating ? "· " + "★".repeat(r.rating) : ""}</span><p class="muted" style="font-size:.9rem">${esc(r.text)}</p></div><button class="btn btn-bad btn-xs" data-action="rev-del" data-id="${r.id}" aria-label="Delete review">${ic("trash")}</button></div>`).join("")}
        <form class="form" data-form="review" style="border-top:1px dashed var(--line);padding-top:1rem" novalidate><b>Add a real review</b>
          <div class="form-row"><div class="field"><label for="rv-n">Student name</label><input class="input" id="rv-n" name="name" maxlength="60"></div><div class="field"><label for="rv-c">City</label><input class="input" id="rv-c" name="city" maxlength="40"></div></div>
          <div class="field"><label for="rv-t">What they said</label><textarea class="textarea" id="rv-t" name="text" maxlength="500"></textarea></div>
          <div class="form-row"><div class="field"><label for="rv-r">Stars</label><select class="select" id="rv-r" name="rating"><option>5</option><option>4</option><option>3</option></select></div><div class="field"><label>Photo <span class="muted">(optional)</span></label><div class="upload"><input type="file" accept="image/*" data-upload="review" aria-label="Review photo"><span class="bar-prog" hidden><i></i></span></div><input type="hidden" name="photo"></div></div>
          <p class="form-msg bad" data-err hidden></p><div><button class="btn btn-ok btn-sm" type="submit">${ic("plus")}Add review</button></div></form></div>
    </div></div>`;
}
const saved = async (f, patch) => { try { await saveSettings(patch); setErr(f, ""); toast("Saved. The website is updated."); } catch (e) { setErr(f, friendly(e)); } };
forms.site = f => { if (!v(f, "name")) return setErr(f, "The academy needs a name."); return saved(f, { name: v(f, "name"), hi: v(f, "hi"), tagline: v(f, "tagline"), announcement: v(f, "announcement"), headline: v(f, "headline"), hiLine: v(f, "hiLine"), heroText: v(f, "heroText"), about: v(f, "about"), certificates: f.elements.certificates.checked }); };
forms.contact = f => { if (digits(v(f, "phone")).length < 10) return setErr(f, "Enter the academy's phone number."); return saved(f, { phone: v(f, "phone"), whatsapp: digits(v(f, "whatsapp")), email: v(f, "email"), timings: v(f, "timings"), address: v(f, "address"), mapLink: v(f, "mapLink"), socials: { instagram: v(f, "instagram"), youtube: v(f, "youtube"), facebook: v(f, "facebook") } }); };
forms.faqs = f => saved(f, { faqs: v(f, "faqs").split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).map(b => { const [q, ...a] = b.split("\n"); return { q: q.trim(), a: a.join(" ").trim() }; }).filter(x => x.q && x.a) });
forms.pay = f => { const upi = v(f, "upi"); if (upi && !/^[\w.-]{2,}@[\w.-]{2,}$/.test(upi)) return setErr(f, "That UPI ID doesn't look right (it looks like name@bank)."); return saved(f, { upi, payee: v(f, "payee"), ...(S.settings.otpUrl ? { otpOn: !!f.elements.otpOn?.checked } : {}), ...(S.settings.callbackReady ? { callbackOn: !!f.elements.callbackOn?.checked } : {}) }); };
forms.chef = f => saved(f, { chef: { ...S.settings.chef, name: v(f, "chefName"), years: v(f, "chefYears"), title: v(f, "chefTitle"), bio: v(f, "bio") } });
forms.review = async f => {
  if (!v(f, "name") || !v(f, "text")) return setErr(f, "Add the student's name and what they said.");
  try { await saveReview({ name: v(f, "name"), city: v(f, "city"), text: v(f, "text"), rating: Number(v(f, "rating")) || 5, photo: v(f, "photo"), order: S.reviews.length, createdAt: Date.now() }); f.reset(); setErr(f, ""); toast("Review added to the home page."); } catch (e) { setErr(f, friendly(e)); }
};
actions["rev-del"] = async b => { if (await confirmBox({ title: "Delete this review?", ok: "Delete", danger: true })) await deleteReview(b.dataset.id); };
actions["gal-del"] = async b => { const g = [...(S.settings.gallery || [])]; g.splice(Number(b.dataset.i), 1); await saveSettings({ gallery: g }); };

/* ---------- staff & login ---------- */
function staff() {
  return top("Staff & login", "Who can open this admin panel, and your password") + `
    <div class="ed-grid"><div class="panel"><div class="panel-head"><h2>Admins</h2></div>
      <div class="list">${S.adm.staff.map(s => `<div class="list-row"><div class="person">${avatar(s.name || s.email)}<div><b>${esc(s.name || s.email)}</b><small>${esc(s.email)}${s.owner ? " · Owner" : ""}</small></div></div>${S.isOwner && !s.owner ? `<button class="btn btn-bad btn-sm" data-action="staff-del" data-email="${esc(s.email)}">Remove</button>` : ""}</div>`).join("") || `<p class="empty">Only you.</p>`}</div>
      ${S.isOwner ? `<form class="form" data-form="staff" style="border-top:1px dashed var(--line);padding-top:1rem" novalidate><b>Add a staff admin</b><span class="hint" style="margin-top:-.6rem">They first create a normal student account on the website, then you add their email here. They log in at #/admin with that email and password.</span>
        <div class="field"><label for="sf-email">Their login email</label><input class="input" id="sf-email" name="email" type="email"></div><p class="form-msg bad" data-err hidden></p><div><button class="btn btn-ok btn-sm" type="submit">${ic("plus")}Make admin</button></div></form>` : ""}</div>
    <form class="panel form" data-form="admin-pass" novalidate><h2 style="font-size:1.2rem">Change your password</h2>
      <div class="field"><label for="ap-cur">Current password</label><input class="input" id="ap-cur" name="current" type="password" autocomplete="current-password"></div>
      <div class="field"><label for="ap-new">New password</label><input class="input" id="ap-new" name="next" type="password" autocomplete="new-password"></div>
      <div class="field"><label for="ap-new2">New password again</label><input class="input" id="ap-new2" name="next2" type="password" autocomplete="new-password"></div>
      <p class="form-msg bad" data-err hidden></p><div><button class="btn btn-primary" type="submit">Update password</button></div></form></div>`;
}
forms.staff = async f => {
  if (!/^\S+@\S+\.\S+$/.test(v(f, "email"))) return setErr(f, "Enter their login email.");
  try { await setStaff(v(f, "email"), true); f.reset(); setErr(f, ""); toast("Admin added. They need to log out and in again."); } catch (e) { setErr(f, friendly(e)); }
};
actions["staff-del"] = async b => { if (await confirmBox({ title: `Remove ${b.dataset.email}?`, body: "They can no longer open the admin panel.", ok: "Remove", danger: true })) { try { await setStaff(b.dataset.email, false); toast("Removed."); } catch (e) { toast(friendly(e), "bad"); } } };
forms["admin-pass"] = async f => {
  const n = f.elements.next.value.replace(/\s/g, "");
  if (n.length < 8) return setErr(f, "Use at least 8 characters for the admin password.");
  if (n !== f.elements.next2.value.replace(/\s/g, "")) return setErr(f, "The two new passwords don't match.");
  try { await changePassword(f.elements.current.value, n); f.reset(); setErr(f, ""); toast("Password updated."); } catch (e) { setErr(f, e.code === "auth/invalid-credential" || e.code === "auth/wrong-password" ? "Current password is wrong." : friendly(e)); }
};

export const searches = {
  g: el => { ui.gq = el.value; },
  pay: el => { ui.paySearch = el.value; },
  stu: el => { ui.stuSearch = el.value; }
};
export async function prepAdmin() {
  // On phones, tables become cards: give every cell the label of its column.
  document.querySelectorAll(".admin-main table").forEach(t => {
    const heads = [...t.querySelectorAll("thead th")].map(th => th.textContent.trim());
    t.querySelectorAll("tbody tr").forEach(tr => [...tr.children].forEach((td, i) => { if (heads[i]) td.dataset.label = heads[i]; }));
  });
  if (S.isAdmin && S.gateway === null) await gatewayStatus();
}
actions["go-add-lesson"] = () => { const f = document.getElementById("add-lesson"); if (!f) return; f.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => document.getElementById("al-t")?.focus({ preventScroll: true }), 350); };
actions["admin-menu"] = () => { const a = document.querySelector(".admin"); if (!a) return; const open = a.classList.toggle("drawer-open"); a.querySelector(".adm-menu")?.setAttribute("aria-expanded", String(open)); if (open) a.querySelector(".admin-nav a")?.focus(); };
