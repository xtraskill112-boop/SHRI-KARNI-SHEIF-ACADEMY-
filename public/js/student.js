// Student area: dashboard, lesson player, payments, notifications, profile, certificate.
import { S, needsEmailOtp, accessOf, canOpenCourse, canOpenLesson, courseProgress, doneMap, loadContent, markDone, setLast, saveProfile, markSeen, changePassword, friendly, fingerprintAvailable, fingerprintDevices, turnOnFingerprint, turnOffFingerprint, fingerprintEmail } from "./data.js";
import { esc, inr, fdate, ftime, digits, prettyPhone, hrs, totalMinutes, ic, cover, toast, videoSource, safeUrl } from "./ui.js";
import { page, go, activePlans, unreadCount, emptyBox } from "./site.js";

export const actions = {}, forms = {};
const needLogin = next => { go(`#/login?next=${encodeURIComponent(next)}`); return ""; };
const PAY_STATUS = { approved: ["ok", "Confirmed"], paid: ["ok", "Paid"], pending: ["wait", "Being checked"], created: ["", "Not completed"], failed: ["bad", "Failed"], rejected: ["bad", "Not confirmed"] };
const payChip = p => { const [cls, label] = PAY_STATUS[p.status] || ["", p.status]; return `<span class="chip dot ${cls}">${label}</span>`; };
const METHOD = { razorpay: "Online", upi: "UPI", cash: "Cash", other: "Other" };
const accountTabs = current => `<nav class="tabs-line" aria-label="My account">${[["dashboard", "My classes"], ["payments", "Payments"], ["notifications", "Notifications"], ["profile", "Profile"]].map(([k, label]) => `<a href="#/${k}" ${current === k ? 'aria-current="page"' : ""}>${label}${k === "notifications" && unreadCount() ? ` (${unreadCount()})` : ""}</a>`).join("")}</nav>`;
const accountPage = (current, title, body) => page(`<div class="wrap desk-body"><div class="page-head"><span class="eyebrow">My account</span><h1>${title}</h1></div>${accountTabs(current)}${body}</div>`);
const firstPlan = () => { const plans = activePlans(); return plans.find(p => p.tag) || plans[0]; };

/* ---------- dashboard ---------- */
export function viewDashboard() {
  if (!S.user) return needLogin("dashboard");
  const fullName = S.profile?.name || S.user.displayName || "Student";
  const access = accessOf(S.access), courses = S.courses;
  const open = courses.filter(c => canOpenCourse(c)), locked = courses.filter(c => !canOpenCourse(c));
  const totalLessons = open.reduce((s, c) => s + c.lessons.length, 0);
  const doneLessons = open.reduce((s, c) => s + courseProgress(c).n, 0);
  const pct = totalLessons ? Math.round(doneLessons / totalLessons * 100) : 0;
  const lastCourse = S.progress?.last && courses.find(c => c.id === S.progress.last.cid);
  const lastLesson = lastCourse?.lessons.find(l => l.id === S.progress.last.lid);
  const until = access.allUntil || Math.max(0, ...Object.values(access.courses));
  const daysLeft = until ? Math.max(0, Math.ceil((until - Date.now()) / 864e5)) : 0;
  const pending = S.myPayments.filter(p => p.status === "pending");
  const finished = open.filter(c => c.lessons.length && courseProgress(c).pct === 100);
  const plan = firstPlan();
  const firstName = esc(fullName.split(" ")[0]);
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const resume = lastCourse && lastLesson && canOpenLesson(lastCourse, lastLesson);
  const tile = (icon, label, value, cls = "") => `<li class="stat ${cls}"><span class="stat-ic">${ic(icon)}</span><b class="sv">${value}</b><span class="sl">${label}</span></li>`;
  return page(`<section class="desk-head"><div class="wrap desk-grid">
      <div class="desk-hello"><span class="eyebrow">${greet}</span><h1>Namaste, ${firstName}</h1><p>${open.length ? "Pick up where you left off, or start something new." : "Watch a free lesson, or join a plan to open every course."}</p>
        <ul class="stat-row" aria-label="Your progress">${tile("trend", "Overall progress", `${pct}%`, "s1")}${tile("check", "Lessons done", `${doneLessons}<small>/${totalLessons}</small>`, "s2")}${tile("book", "Courses open", open.length, "s3")}${access.allUntil ? tile("cal", "Days left", daysLeft, "s4") : tile("award", "Certificates", finished.length, "s4")}</dl></div>
      <div class="pass" aria-label="Your access"><div class="top"><small>Membership</small><span class="state ${!access.blocked && until ? "" : "off"}">${access.blocked ? "Paused" : until ? "Active" : "No plan yet"}</span></div>
        <div class="who">${esc(fullName)}<small>ID SKCA-${S.user.uid.slice(0, 6).toUpperCase()}</small></div>
        <div class="row"><div><span>Includes</span><b>${access.allUntil ? "All courses" : Object.keys(access.courses).length ? `${Object.keys(access.courses).length} course${Object.keys(access.courses).length > 1 ? "s" : ""}` : "Free lessons"}</b></div><div><span>Valid until</span><b>${until ? (until > 4e12 ? "No end date" : fdate(until)) : "—"}</b></div></div>
        ${plan && (!until || daysLeft <= 15) && !access.blocked ? `<a class="btn btn-light btn-sm" href="#/checkout/plan/${esc(plan.id)}">${until ? "Renew access" : "Choose a plan"}</a>` : ""}
        <span class="pass-mark" aria-hidden="true">श्री</span></div>
    </div></section>
  <div class="wrap desk-body">
    ${accountTabs("dashboard")}
    ${needsEmailOtp() ? `<div class="notice info"><p>${ic("mail")}Please verify your email (${esc(S.user.email)}) with a 6-digit code before you buy a plan.</p><a class="btn btn-dark btn-sm" href="#/verify-email?next=dashboard">Verify email</a></div>` : ""}
    ${access.blocked ? `<div class="notice bad"><p>${ic("lock")}Your access is paused. Please call the academy on ${esc(prettyPhone(S.settings.phone))}.</p></div>` : ""}
    ${pending.map(p => `<div class="notice wait"><p>${ic("clock")}Your UPI payment of ${inr(p.amount)} for ${esc(p.itemName)} is being checked by the academy. You will get a notification when it is confirmed.</p></div>`).join("")}
    ${!access.blocked && until && until < 4e12 && daysLeft <= 7 ? `<div class="notice wait"><p>${ic("cal")}Your access ends on ${fdate(until)}. Renew before then to keep watching.</p></div>` : ""}
    ${resume ? `<h2 class="h-sec">Continue learning</h2>
      <a class="resume" href="#/learn/${esc(lastCourse.id)}/${esc(lastLesson.id)}"><span class="photo">${cover(lastCourse)}<span class="r-play">${ic("play")}</span></span><span class="r-info"><small>${esc(lastCourse.title)}</small><b>${esc(lastLesson.t)}</b><span class="r-prog"><span class="progress"><i style="width:${courseProgress(lastCourse).pct}%"></i></span><small>${courseProgress(lastCourse).pct}%</small></span></span><span class="btn btn-primary">Resume${ic("arrow")}</span></a>` : ""}
    <h2 class="h-sec">${open.length ? "My courses" : "Courses"}</h2>
    ${open.length ? `<div class="my-grid">${open.map(c => courseTile(c)).join("")}</div>`
      : emptyBox("book", "No courses open yet", "Free demo lessons are open to everyone. A plan opens every course.", plan ? `<a class="btn btn-primary" href="#/checkout/plan/${esc(plan.id)}">Choose a plan</a>` : "")}
    ${finished.length && S.settings.certificates !== false ? `<h2 class="h-sec">Certificates</h2><div class="cert-list">${finished.map(c => `<a class="cert-chip" href="#/certificate/${esc(c.id)}"><span>${ic("award")}</span><div><b>${esc(c.title)}</b><small>Course completed · view certificate</small></div>${ic("arrow")}</a>`).join("")}</div>` : ""}
    ${locked.length ? `<h2 class="h-sec">Explore more</h2><div class="my-grid">${locked.map(c => courseTile(c, true)).join("")}</div>` : ""}
  </div>`);
}
function courseTile(c, locked = false) {
  const p = courseProgress(c);
  return `<a class="my-card" href="#/${locked ? "course" : "learn"}/${esc(c.id)}"><span class="photo">${cover(c)}${locked ? `<span class="lock-badge">${ic("lock")}</span>` : p.pct === 100 ? `<span class="done-badge">${ic("check")}Done</span>` : ""}</span>
    <span class="mc-body"><b>${esc(c.title)}</b><small>${c.lessons.length} lessons · ${hrs(totalMinutes(c))}${locked && c.lessons.some(l => l.free) ? " · free preview" : ""}</small>
    ${locked ? `<span class="mc-cta">View course${ic("arrow")}</span>` : `<span class="r-prog"><span class="progress"><i style="width:${p.pct}%"></i></span><small>${p.n}/${p.total}</small></span>`}</span></a>`;
}

/* ---------- lesson player ---------- */
export function viewLearn(cid, lid) {
  const c = S.courses.find(x => x.id === cid);
  if (!c) return page(`<div class="wrap" style="padding-block:3rem">${emptyBox("book", "Course not found", "", `<a class="btn btn-primary" href="#/dashboard">My classes</a>`)}</div>`);
  if (!c.lessons.length) return page(`<div class="wrap" style="padding-block:3rem">${emptyBox("video", "Lessons are being added", "", `<a class="btn btn-primary" href="#/course/${esc(c.id)}">Back to the course</a>`)}</div>`);
  const done = doneMap(c.id);
  let lesson = c.lessons.find(x => x.id === lid);
  if (!lesson) lesson = c.lessons.find(x => !done[x.id] && canOpenLesson(c, x)) || c.lessons.find(x => canOpenLesson(c, x)) || c.lessons[0];
  const i = c.lessons.indexOf(lesson), allowed = canOpenLesson(c, lesson), prog = courseProgress(c);
  const next = c.lessons[i + 1], prev = c.lessons[i - 1];
  const keep = `${esc(c.id)}/${esc(lesson.id)}/${allowed}`;
  return page(`<div class="wrap">
    <nav class="crumb" aria-label="Breadcrumb"><a href="#/course/${esc(c.id)}">${esc(c.title)}</a><span aria-hidden="true">/</span><span>Lesson ${i + 1}</span></nav>
    <div class="learn">
      <div class="learn-main">
        <div id="player-slot" data-keep="${keep}" data-cid="${esc(c.id)}" data-lid="${esc(lesson.id)}">${allowed ? `<div class="vplayer"><div class="no-video"><div class="spinner" role="status" aria-label="Loading video"></div></div></div>` : lockedPlayer(c)}</div>
        <div class="lesson-title"><div><span class="hi">${esc(c.hi || "")}</span><h1>${esc(lesson.t)}</h1><span class="muted num">Lesson ${i + 1} of ${c.lessons.length} · ${lesson.dur || 0} min</span></div>
          <div class="lesson-actions">${allowed && S.user ? (done[lesson.id] ? `<span class="chip dot ok">Completed</span>` : `<button class="btn btn-ok btn-sm" data-action="done" data-cid="${esc(c.id)}" data-lid="${esc(lesson.id)}">${ic("check")}Mark as complete</button>`) : ""}
            ${prev ? `<a class="btn btn-ghost btn-sm" href="#/learn/${esc(c.id)}/${esc(prev.id)}">${ic("back")}Previous</a>` : ""}${next ? `<a class="btn btn-ghost btn-sm" href="#/learn/${esc(c.id)}/${esc(next.id)}">Next${ic("arrow")}</a>` : ""}</div></div>
        ${allowed && !S.user ? `<div class="notice info" style="margin-top:0"><p>${ic("user")}Create a free account to keep track of the lessons you finish.</p><a class="btn btn-primary btn-sm" href="#/register?next=${encodeURIComponent(`learn/${c.id}/${lesson.id}`)}">Create account</a></div>` : ""}
        <div id="notes-slot" data-keep="${keep}"></div>
      </div>
      <aside class="side"><div class="card" style="padding:1.1rem 1.2rem">
        <div class="card-h" style="margin-bottom:.2rem"><h2 style="font-size:1.15rem">${esc(c.title)}</h2>${S.user ? `<span class="muted num" style="font-size:.9rem">${prog.n}/${prog.total} done</span>` : ""}</div>
        ${S.user ? `<span class="progress" style="margin-bottom:.4rem"><i style="width:${prog.pct}%"></i></span>` : ""}
        <ol class="lessons">${c.lessons.map((x, j) => { const can = canOpenLesson(c, x), dn = done[x.id] && x.id !== lesson.id; return `<li class="lesson ${x.id === lesson.id ? "is-current" : ""}" ${x.id === lesson.id ? 'aria-current="step"' : ""}><span class="idx num ${dn ? "done" : ""}">${dn ? ic("check") : j + 1}</span><span><span class="t">${esc(x.t)}</span><span class="d num">${x.dur || 0} min${x.free && !canOpenCourse(c) ? " · free" : ""}</span></span>${can ? (x.id === lesson.id ? "" : `<a class="btn btn-ghost btn-xs" href="#/learn/${esc(c.id)}/${esc(x.id)}" aria-label="Open ${esc(x.t)}">${ic("play")}</a>`) : `<span class="lock" aria-label="Locked">${ic("lock")}</span>`}</li>`; }).join("")}</ol>
        ${prog.pct === 100 && S.settings.certificates !== false ? `<a class="btn btn-primary btn-block" style="margin-top:.8rem" href="#/certificate/${esc(c.id)}">${ic("award")}View certificate</a>` : ""}
      </div></aside>
    </div>
  </div>`);
}
function lockedPlayer(c) {
  const plan = firstPlan();
  return `<div class="vplayer player"><div class="locked">${ic("lock")}<b>This lesson is part of the course</b><p>Enrol in a plan to open every lesson of every course.</p>
    <div class="hero-ctas" style="justify-content:center">${plan ? `<a class="btn btn-primary btn-sm" href="#/checkout/plan/${esc(plan.id)}">See plans</a>` : ""}${c.price > 0 ? `<a class="btn btn-light btn-sm" href="#/checkout/course/${esc(c.id)}">This course only · ${inr(c.price)}</a>` : ""}</div></div></div>`;
}
let lastSaved = "";
/** Runs after the lesson page renders: loads the protected video link and recipe card. */
export async function hydrateLesson() {
  const slot = document.getElementById("player-slot");
  if (!slot || slot.dataset.ready || slot.querySelector(".player")) return;
  slot.dataset.ready = "1";
  const { cid, lid } = slot.dataset;
  const c = S.courses.find(x => x.id === cid), lesson = c?.lessons.find(x => x.id === lid);
  const content = await loadContent(cid, lid);
  if (slot.dataset.cid !== cid || slot.dataset.lid !== lid || !document.body.contains(slot)) { delete slot.dataset.ready; return; }
  if (content.locked) { slot.innerHTML = lockedPlayer(c); return; }
  const src = videoSource(content.video);
  const mark = esc(S.profile?.phone ? prettyPhone(S.profile.phone) : S.user?.email || "");
  slot.innerHTML = src ? `<div class="vplayer">${src.type === "iframe"
      ? `<iframe src="${esc(src.src)}" title="${esc(lesson.t)}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
      : `<video src="${esc(src.src)}" controls playsinline controlslist="nodownload" preload="metadata"></video>`}${mark ? `<span class="watermark" aria-hidden="true">${mark}</span>` : ""}</div>`
    : `<div class="vplayer"><div class="no-video">${ic("video")}<b>The video for this lesson is being uploaded</b><p>The recipe card is below, so you can read through it in the meantime.</p></div></div>`;
  const video = slot.querySelector("video");
  if (video) { video.addEventListener("contextmenu", e => e.preventDefault()); video.addEventListener("ended", () => S.user && !doneMap(cid)[lid] && actions.done({ dataset: { cid, lid } })); }
  const notes = document.getElementById("notes-slot");
  if (notes) notes.innerHTML = recipeCard(content);
  if (S.user && lastSaved !== `${cid}/${lid}`) { lastSaved = `${cid}/${lid}`; setLast(cid, lid); }
}
function recipeCard(ct) {
  const ing = ct.ing || [], steps = ct.steps || [];
  if (!ct.dish && !ing.length && !steps.length && !ct.notes) return "";
  return `<section class="card recipe" aria-label="Recipe card"><div class="recipe-top"><span class="eyebrow">Recipe card</span><h2>${esc(ct.dish || "Lesson notes")}</h2>${ct.serves ? `<p class="serves">${esc(ct.serves)}</p>` : ""}</div>
    <div class="recipe-body">${ing.length ? `<div><h3>Ingredients</h3><ul class="ing">${ing.map(x => `<li><b>${esc(x.q || "As needed")}</b><span>${esc(x.n)}</span></li>`).join("")}</ul></div>` : ""}
    ${steps.length ? `<div><h3>Method</h3><ol class="method">${steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol></div>` : ""}
    ${ct.notes ? `<div><h3>Notes</h3><p style="white-space:pre-line;color:var(--ink-2);margin-top:.5rem">${esc(ct.notes)}</p></div>` : ""}</div></section>`;
}
actions.done = async b => {
  const { cid, lid } = b.dataset;
  try {
    await markDone(cid, lid);
    const c = S.courses.find(x => x.id === cid);
    const p = courseProgress(c, { done: { ...(S.progress?.done || {}), [cid]: { ...doneMap(cid), [lid]: 1 } } });
    if (p.pct === 100) toast(`You have completed ${c.title}. Your certificate is ready.`);
    else {
      toast("Lesson marked as complete.");
      const next = c.lessons[c.lessons.findIndex(l => l.id === lid) + 1];
      if (next && canOpenLesson(c, next)) setTimeout(() => go(`#/learn/${cid}/${next.id}`), 600);
    }
  } catch (e) { toast(friendly(e), "bad"); }
};

/* ---------- payments ---------- */
export function viewPayments() {
  if (!S.user) return needLogin("payments");
  const list = S.myPayments.filter(p => p.status !== "created");
  return accountPage("payments", "Payments", list.length ? `<div class="table-wrap" tabindex="0" role="region" aria-label="Payment history"><table><thead><tr><th scope="col">Date</th><th scope="col">For</th><th scope="col" class="r">Amount</th><th scope="col">Method</th><th scope="col">Reference</th><th scope="col">Status</th></tr></thead><tbody>
      ${list.map(p => `<tr><td class="num">${ftime(p.createdAt)}</td><td>${esc(p.itemName)}${p.note ? `<span class="sub">${esc(p.note)}</span>` : ""}</td><td class="r num">${inr(p.amount)}</td><td>${METHOD[p.method] || esc(p.method || "")}</td><td class="mono">${esc(p.utr || p.razorpay?.paymentId || "—")}</td><td>${payChip(p)}</td></tr>`).join("")}
    </tbody></table></div>` : emptyBox("rupee", "No payments yet", "Your payments will be listed here after you join a plan.", `<a class="btn btn-primary" href="#/" data-then="fees">See fees</a>`));
}

/* ---------- notifications ---------- */
export function viewNotifications() {
  if (!S.user) return needLogin("notifications");
  const seen = S.profile?.seenAt || 0;
  const all = [...S.notes.mine, ...S.notes.all].sort((a, b) => b.createdAt - a.createdAt);
  setTimeout(markSeen, 1500);
  return accountPage("notifications", "Notifications", all.length ? `<div class="note-list">${all.map(n => `<div class="note ${n.createdAt > seen ? "unread" : ""}">${ic(n.to === "all" ? "chat" : "bell")}<div><b>${esc(n.title)}</b><p>${esc(n.body)}</p><small class="muted">${ftime(n.createdAt)}${n.createdAt > seen ? " · New" : ""}</small></div>${n.link ? `<a class="btn btn-ghost btn-sm" href="${esc(safeUrl(n.link))}">Open</a>` : ""}</div>`).join("")}</div>`
    : emptyBox("bell", "No notifications", "Payment confirmations and messages from the academy will appear here."));
}

/* ---------- profile ---------- */
export function viewProfile() {
  if (!S.user) return needLogin("profile");
  const p = S.profile || {};
  const passwordLogin = S.user.providerData.some(x => x.providerId === "password");
  return accountPage("profile", "Profile", `<div class="ed-grid">
      <form class="card form" data-form="profile" novalidate><h2 style="font-size:1.3rem">Your details</h2>
        <div class="field"><label for="pf-name">Full name</label><input class="input" id="pf-name" name="name" value="${esc(p.name || S.user.displayName || "")}" maxlength="80" required><span class="hint">This name is printed on your certificates.</span></div>
        <div class="form-row"><div class="field"><label for="pf-phone">Mobile number</label><input class="input" id="pf-phone" name="phone" type="tel" inputmode="numeric" value="${esc(p.phone || "")}"></div><div class="field"><label for="pf-city">City</label><input class="input" id="pf-city" name="city" value="${esc(p.city || "")}" maxlength="60"></div></div>
        <div class="field"><label for="pf-email">Email</label><input class="input" id="pf-email" value="${esc(S.user.email || "")}" disabled></div>
        <p class="form-msg bad" data-err role="alert" hidden></p><div><button class="btn btn-primary" type="submit">Save changes</button></div></form>
      ${passwordLogin ? `<form class="card form" data-form="password" novalidate><h2 style="font-size:1.3rem">Change password</h2>
        <div class="field"><label for="pw-cur">Current password</label><input class="input" id="pw-cur" name="current" type="password" autocomplete="current-password"></div>
        <div class="field"><label for="pw-new">New password</label><input class="input" id="pw-new" name="next" type="password" autocomplete="new-password" minlength="6"><span class="hint">At least 6 characters.</span></div>
        <p class="form-msg bad" data-err role="alert" hidden></p><div><button class="btn btn-ghost" type="submit">Update password</button></div></form>` : ""}
      ${passwordLogin ? `<section class="card form fp-card" id="fp-card" aria-labelledby="fp-h" ${fp.state === "none" ? "hidden" : ""}>${fpCardBody()}</section>` : ""}
    </div>`);
}
/* fingerprint / face login card: filled in after render (needs the device check and the server) */
const fp = { state: "loading", devices: [], available: false, uid: "", at: 0 };
function fpCardBody() {
  const n = fp.devices.length, here = n > 0 && !!S.user && fingerprintEmail() === (S.user.email || "").toLowerCase(); // this phone is one of them
  const list = n ? `<ul class="fp-list">${fp.devices.map(d => `<li>${ic("finger")}<span><b>${esc(d.device)}</b><small class="muted">Added ${fdate(d.addedAt)}${d.usedAt ? " · last used " + fdate(d.usedAt) : ""}</small></span></li>`).join("")}</ul>` : "";
  return `<h2 id="fp-h" style="font-size:1.3rem">${ic("finger")} Fingerprint login</h2>
    <p class="muted" style="margin:0">Log in with your phone's fingerprint or face unlock instead of typing your password. Your fingerprint stays on your phone; the academy never sees it.</p>
    ${fp.state === "loading" ? `<p class="muted" style="margin:0">Checking this device…</p>` : `
    <p style="margin:0"><span class="chip dot ${n ? "ok" : ""}">${n ? `On for ${n} device${n > 1 ? "s" : ""}` : "Off"}</span></p>${list}
    ${here ? `<p class="hint" style="margin:0">This device is set up. On the login page, tap "Log in with fingerprint".</p>` : ""}
    ${fp.available ? "" : `<p class="hint" style="margin:0">This device has no fingerprint or face unlock the browser can use. Open the website on your phone to turn it on there.</p>`}
    <p class="form-msg bad" data-err role="alert" hidden></p>
    <div class="row-btns">${fp.available && !here ? `<button type="button" class="btn btn-primary" data-action="fp-on">${ic("finger")}${n ? "Add this device" : "Turn on fingerprint login"}</button>` : ""}${n ? `<button type="button" class="btn btn-ghost" data-action="fp-off">Turn off on all devices</button>` : ""}</div>`}`;
}
const paintFp = () => { const el = document.getElementById("fp-card"); if (el) { el.innerHTML = fpCardBody(); el.hidden = fp.state === "none"; } };
export async function prepFingerprintCard() {
  if (!document.getElementById("fp-card") || fp.busy || !S.user) return;
  if (fp.uid === S.user.uid && Date.now() - fp.at < 60e3) return; // fresh enough: live re-renders keep the last result
  if (fp.uid !== S.user.uid) { Object.assign(fp, { state: "loading", devices: [], uid: S.user.uid }); paintFp(); }
  fp.busy = true; fp.at = Date.now();
  try {
    fp.available = await fingerprintAvailable();
    fp.devices = await fingerprintDevices().catch(() => null);
    fp.state = fp.devices === null ? "none" : "ready"; // server not set up yet: hide the card
    fp.devices = fp.devices || [];
  } finally { fp.busy = false; }
  paintFp();
}
actions["fp-on"] = async b => {
  const card = b.closest(".fp-card"); b.classList.add("busy"); b.disabled = true;
  try { await turnOnFingerprint(); fp.devices = await fingerprintDevices(); paintFp(); toast("Fingerprint login is on. Next time, tap \"Log in with fingerprint\"."); }
  catch (e) { setErr(card, friendly(e)); b.classList.remove("busy"); b.disabled = false; }
};
actions["fp-off"] = async b => {
  const card = b.closest(".fp-card"); b.disabled = true;
  try { await turnOffFingerprint(); fp.devices = []; paintFp(); toast("Fingerprint login is off. Use your password to log in."); }
  catch (e) { setErr(card, friendly(e)); b.disabled = false; }
};
const setErr = (f, msg, cls = "bad") => { const el = f.querySelector("[data-err]"); el.className = "form-msg " + cls; el.textContent = msg; el.hidden = !msg; };
forms.profile = async f => {
  const name = f.elements.name.value.trim();
  if (!name) return setErr(f, "Please enter your name.");
  if (f.elements.phone.value && digits(f.elements.phone.value).length < 10) return setErr(f, "Please enter a 10-digit mobile number.");
  try { await saveProfile({ name, phone: f.elements.phone.value, city: f.elements.city.value }); setErr(f, "Your details have been saved.", "ok"); } catch (e) { setErr(f, friendly(e)); }
};
forms.password = async f => {
  if (f.elements.next.value.replace(/\s/g, "").length < 6) return setErr(f, "Please use at least 6 characters for the new password.");
  try { await changePassword(f.elements.current.value, f.elements.next.value); f.reset(); setErr(f, "Your password has been changed.", "ok"); }
  catch (e) { setErr(f, e.code === "auth/invalid-credential" || e.code === "auth/wrong-password" ? "Your current password is not correct." : friendly(e)); }
};

/* ---------- certificate ---------- */
export function viewCertificate(cid) {
  if (!S.user) return needLogin(`certificate/${cid}`);
  const c = S.courses.find(x => x.id === cid);
  const complete = c && c.lessons.length && courseProgress(c).pct === 100;
  if (!complete || S.settings.certificates === false) return page(`<div class="wrap" style="padding-block:3rem">${emptyBox("award", "Certificate not available yet", "Complete every lesson of the course to receive your certificate.", `<a class="btn btn-primary" href="#/dashboard">My classes</a>`)}</div>`);
  const completedOn = Math.max(...Object.values(doneMap(cid)).map(Number).filter(Boolean));
  const number = `SKCA-${cid.slice(0, 3).toUpperCase()}-${S.user.uid.slice(0, 5).toUpperCase()}`;
  const s = S.settings;
  return page(`<div class="wrap cert-page"><div class="cert-actions"><a class="btn btn-ghost btn-sm" href="#/dashboard">${ic("back")}My classes</a><button class="btn btn-primary btn-sm" data-action="print">Print or save as PDF</button><span class="muted" style="font-size:.9rem">In the print window, choose “Save as PDF” to download.</span></div>
    <div class="cert">
      <img class="cert-logo" src="${esc(s.logo || "/img/logo.svg")}" alt="${esc(s.name)}">
      <div class="brandline">${esc(s.hi)}</div>
      <div class="title">Certificate of Completion</div>
      <div class="lead">This is to certify that</div>
      <div class="name">${esc(S.profile?.name || S.user.displayName || "Student")}</div>
      <div class="lead">has completed the course</div>
      <div class="course">${esc(c.title)}</div>
      <div class="lead">${c.lessons.length} lessons · ${hrs(totalMinutes(c))} of instruction · ${esc(s.name)}</div>
      <div class="foot"><div class="sig"><b>${esc(s.chef?.name || s.name)}</b>${esc(s.chef?.name ? (s.chef.title || "Head Chef") : "")}</div><img class="seal" src="/img/logo-mark.svg" alt="" aria-hidden="true"><div class="sig" style="text-align:right"><b>${fdate(completedOn)}</b>Certificate no. ${esc(number)}</div></div>
    </div></div>`);
}
actions.print = () => window.print();
