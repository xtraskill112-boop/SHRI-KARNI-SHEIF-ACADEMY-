// Student panel: dashboard, lesson player, payments, profile, notifications, certificate.
import { S, accessOf, canOpenCourse, canOpenLesson, courseProgress, doneMap, loadContent, markDone, setLast, saveProfile, markSeen, changePassword, friendly } from "./data.js";
import { esc, inr, fdate, ftime, digits, prettyPhone, ic, art, TORAN, toast, confetti, videoSource, smooth, hrs } from "./ui.js";
import { page, go, courseArt, activePlans, unreadCount } from "./site.js";

export const actions = {}, forms = {};
const needLogin = next => { go(`#/login?next=${encodeURIComponent(next)}`); return ""; };
const payChip = p => ({ approved: `<span class="chip dot ok">Confirmed</span>`, paid: `<span class="chip dot ok">Paid</span>`, pending: `<span class="chip dot wait">Checking</span>`, created: `<span class="chip">Not completed</span>`, failed: `<span class="chip dot bad">Failed</span>`, rejected: `<span class="chip dot bad">Not found</span>` }[p.status] || esc(p.status));
const tabs = cur => `<nav class="tabs-line" aria-label="My account">${[["dashboard", "My classes"], ["payments", "Payments"], ["notifications", "Notifications"], ["profile", "Profile"]].map(([k, l]) => `<a href="#/${k}" ${cur === k ? 'aria-current="page"' : ""}>${l}${k === "notifications" && unreadCount() ? ` <span class="chip rani">${unreadCount()}</span>` : ""}</a>`).join("")}</nav>`;

/* ---------- dashboard ---------- */
export function viewDashboard() {
  if (!S.user) return needLogin("dashboard");
  const name = (S.profile?.name || S.user.displayName || "Student").split(" ")[0];
  const a = accessOf(S.access), cs = S.courses;
  const mine = cs.filter(c => canOpenCourse(c));
  const others = cs.filter(c => !canOpenCourse(c));
  const totalL = mine.reduce((s, c) => s + c.lessons.length, 0);
  const doneL = mine.reduce((s, c) => s + courseProgress(c).n, 0);
  const pct = totalL ? Math.round(doneL / totalL * 100) : 0;
  const last = S.progress?.last && cs.find(c => c.id === S.progress.last.cid);
  const lastL = last?.lessons.find(l => l.id === S.progress.last.lid);
  const until = a.allUntil || Math.max(0, ...Object.values(a.courses));
  const daysLeft = until ? Math.max(0, Math.ceil((until - Date.now()) / 864e5)) : 0;
  const pending = S.myPayments.filter(p => p.status === "pending");
  const R = 36, C = 2 * Math.PI * R;
  const certs = mine.filter(c => c.lessons.length && courseProgress(c).pct === 100);
  return page(`<section class="me-band"><div class="wrap me-grid">
      <div class="me-hello"><span class="hi">नमस्ते, <em>${esc(name)}</em></span><p>What are we cooking today?</p>
        <div class="me-stats">
          <div class="ring" role="img" aria-label="${pct}% of your lessons done"><svg viewBox="0 0 86 86"><circle cx="43" cy="43" r="${R}" fill="none" stroke="rgb(255 255 255 / .14)" stroke-width="9"/><circle cx="43" cy="43" r="${R}" fill="none" style="stroke:var(--genda)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(C * pct / 100).toFixed(1)} ${C.toFixed(1)}"/></svg><b class="num">${pct}%</b></div>
          <dl class="me-stat"><dt>lessons done</dt><dd class="num">${doneL}/${totalL}</dd></dl>
          <dl class="me-stat"><dt>courses open</dt><dd class="num">${mine.length}</dd></dl>
          <dl class="me-stat"><dt>${a.allUntil ? "days left" : "certificates"}</dt><dd class="num">${a.allUntil ? daysLeft : certs.length}</dd></dl>
        </div></div>
      <div class="mcard ${a.allUntil || Object.keys(a.courses).length ? "" : "off"}"><div class="top"><b>${esc(S.settings.name.replace(/\s*chef academy\s*$/i, ""))}</b><small>MEMBER CARD</small></div>
        <div class="who">${esc(S.profile?.name || S.user.displayName || "Student")}<small>SKCA-${S.user.uid.slice(0, 6).toUpperCase()}</small></div>
        <div class="bottom"><div><span>ACCESS</span><b>${a.allUntil ? "All courses" : Object.keys(a.courses).length ? Object.keys(a.courses).length + " course(s)" : "Free lessons"}</b></div><div><span>VALID TILL</span><b class="num">${until ? (until > 4e12 ? "Lifetime" : fdate(until)) : "—"}</b></div><span class="state">${a.blocked ? "Paused" : until ? "Active" : "Not joined"}</span></div></div>
    </div></section>
  <main class="wrap">
    ${tabs("dashboard")}
    ${a.blocked ? `<div class="notice bad"><p>${ic("lock")}Your access is paused. Please call the academy on ${esc(prettyPhone(S.settings.phone))}.</p></div>` : ""}
    ${pending.map(p => `<div class="notice wait"><p>${ic("clock")}Your UPI payment of ${inr(p.amount)} for ${esc(p.itemName)} is waiting for the academy to confirm it. You'll get a notification.</p></div>`).join("")}
    ${!mine.filter(c => !c.isFree).length && !pending.length ? `<div class="notice wait"><p>${ic("star")}You can watch the free lessons now. Join a plan to open every course.</p><a class="btn btn-primary btn-sm" href="#/" data-then="fees">See plans</a></div>` : ""}
    ${!a.blocked && until && until < 4e12 && daysLeft <= 7 ? `<div class="notice bad"><p>${ic("cal")}Your access ends on ${fdate(until)}. Renew now so your classes don't stop.</p><a class="btn btn-primary btn-sm" href="#/checkout/plan/${esc((activePlans()[0] || {}).id || "")}">Renew</a></div>` : ""}
    ${last && lastL && canOpenLesson(last, lastL) ? `<h2 class="h-sec" style="margin-top:1.5rem">Continue where you left off</h2>
      <a class="mc" style="--tile:${esc(last.tile)};grid-template-columns:96px minmax(0,1fr) auto;text-decoration:none;color:inherit" href="#/learn/${esc(last.id)}/${esc(lastL.id)}"><span class="mini" style="width:96px;height:76px">${art(last.art || "thali", "")}</span><span><b>${esc(lastL.t)}</b><small>${esc(last.title)} · ${courseProgress(last).pct}% done</small><span class="progress"><i style="width:${courseProgress(last).pct}%"></i></span></span><span class="go-circle">${ic("play")}</span></a>` : ""}
    <h2 class="h-sec">${mine.length ? "My courses" : "Courses"}</h2>
    ${mine.length ? `<div class="dash-cards">${mine.map(c => myCourseCard(c)).join("")}</div>` : `<div class="empty-state">${art("thali")}<b>No courses open yet</b><p>Free lessons are open to everyone. Join a plan to open all courses.</p><a class="btn btn-primary" href="#/" data-then="fees">See plans</a></div>`}
    ${certs.length && S.settings.certificates !== false ? `<h2 class="h-sec">My certificates</h2><div class="dash-cards">${certs.map(c => `<a class="cc" href="#/certificate/${esc(c.id)}" style="--tile:${esc(c.tile)}"><div class="body"><span class="chip ok">${ic("award")}Completed</span><b>${esc(c.title)}</b><small>Open and download your certificate</small></div></a>`).join("")}</div>` : ""}
    ${others.length ? `<h2 class="h-sec">More courses to unlock</h2><div class="dash-cards">${others.map(c => myCourseCard(c, true)).join("")}</div>` : ""}
  </main>`);
}
function myCourseCard(c, locked) {
  const p = courseProgress(c);
  return `<a class="cc" href="#/${locked ? "course" : "learn"}/${esc(c.id)}" style="--tile:${esc(c.tile)}"><div class="tile">${courseArt(c)}<div class="tile-tags">${locked ? `<span class="ttag">${ic("lock")} Locked</span>` : p.pct === 100 ? `<span class="ttag free">Completed</span>` : ""}</div></div>
    <div class="body"><span class="hi" style="color:var(--rani-ink)">${esc(c.hi || "")}</span><b>${esc(c.title)}</b><small class="num">${locked ? `${c.lessons.length} lessons${c.lessons.some(l => l.free) ? " · free preview" : ""}` : `${p.n}/${p.total} lessons · ${p.pct}%`}</small>${locked ? "" : `<span class="progress"><i style="width:${p.pct}%"></i></span>`}</div></a>`;
}

/* ---------- lesson player ---------- */
export function viewLearn(cid, lid) {
  const c = S.courses.find(x => x.id === cid);
  if (!c) return page(`<main class="wrap"><div class="empty-state" style="margin-top:2rem">${art("thali")}<b>Course not found</b><a class="btn btn-primary" href="#/dashboard">My classes</a></div></main>`);
  if (!c.lessons.length) return page(`<main class="wrap"><div class="empty-state" style="margin-top:2rem">${art(c.art || "thali")}<b>Lessons are coming soon</b><a class="btn btn-primary" href="#/course/${esc(c.id)}">Back to course</a></div></main>`);
  const done = doneMap(c.id);
  let l = c.lessons.find(x => x.id === lid);
  if (!l) l = c.lessons.find(x => !done[x.id] && canOpenLesson(c, x)) || c.lessons.find(x => canOpenLesson(c, x)) || c.lessons[0];
  const i = c.lessons.indexOf(l), ok = canOpenLesson(c, l), prog = courseProgress(c);
  const next = c.lessons[i + 1], prev = c.lessons[i - 1];
  return page(`<main class="wrap" style="--tile:${esc(c.tile)}">
    <div class="crumb"><a href="#/course/${esc(c.id)}" style="color:var(--rani-ink);font-weight:800;text-decoration:none">${ic("back")} ${esc(c.title)}</a><span>/</span><span>Lesson ${i + 1}</span></div>
    <div class="learn">
      <div class="learn-main">
        <div id="player-slot" data-keep="${esc(c.id)}/${esc(l.id)}/${ok}" data-cid="${esc(c.id)}" data-lid="${esc(l.id)}">${ok ? `<div class="vplayer"><div class="no-video"><div class="spinner"></div></div></div>` : lockedPlayer(c)}</div>
        <div class="lesson-title"><div><span class="hi">${esc(c.hi || "")}</span><h2>${esc(l.t)}</h2><span class="muted num" style="font-weight:600">Lesson ${i + 1} of ${c.lessons.length} · ${l.dur || 0} min</span></div>
          <div class="lesson-actions">${ok && S.user ? (done[l.id] ? `<span class="chip dot ok">Completed</span>` : `<button class="btn btn-ok btn-sm" data-action="done" data-cid="${esc(c.id)}" data-lid="${esc(l.id)}">${ic("check")}Mark as complete</button>`) : ""}
            ${prev ? `<a class="btn btn-ghost btn-sm" href="#/learn/${esc(c.id)}/${esc(prev.id)}" aria-label="Previous lesson">${ic("back")}</a>` : ""}${next ? `<a class="btn btn-ghost btn-sm" href="#/learn/${esc(c.id)}/${esc(next.id)}">Next ${ic("arrow")}</a>` : ""}</div></div>
        ${ok && !S.user ? `<div class="notice wait" style="margin-top:0"><p>${ic("user")}Create a free account to save your progress.</p><a class="btn btn-primary btn-sm" href="#/register?next=${encodeURIComponent(`learn/${c.id}/${l.id}`)}">Sign up free</a></div>` : ""}
        <div id="notes-slot" data-keep="${esc(c.id)}/${esc(l.id)}/${ok}"></div>
      </div>
      <div class="side"><div class="card" style="padding:1rem">
        <div class="card-h" style="margin-bottom:.4rem"><h2 style="font-size:1.1rem">${esc(c.title)}</h2>${S.user ? `<span class="chip rani num">${prog.pct}%</span>` : ""}</div>
        ${S.user ? `<span class="progress" style="margin-bottom:.6rem"><i style="width:${prog.pct}%"></i></span>` : ""}
        <ol class="lessons">${c.lessons.map((x, j) => { const can = canOpenLesson(c, x), dn = done[x.id] && x.id !== l.id; return `<li class="lesson ${x.id === l.id ? "is-current" : ""}"><span class="idx num ${dn ? "done" : ""}">${dn ? ic("check") : j + 1}</span><span><span class="t">${esc(x.t)}</span><span class="d num">${x.dur || 0} min${x.free && !canOpenCourse(c) ? " · free" : ""}</span></span>${can ? (x.id === l.id ? `<span class="chip rani">Now</span>` : `<a class="btn btn-ghost btn-sm" href="#/learn/${esc(c.id)}/${esc(x.id)}" aria-label="Open ${esc(x.t)}">${ic("play")}</a>`) : `<span class="lock">${ic("lock")}</span>`}</li>`; }).join("")}</ol>
        ${prog.pct === 100 && S.settings.certificates !== false ? `<a class="btn btn-primary btn-block" style="margin-top:.8rem" href="#/certificate/${esc(c.id)}">${ic("award")}Get your certificate</a>` : ""}
      </div></div>
    </div>
  </main>`);
}
function lockedPlayer(c) {
  const plans = activePlans();
  return `<div class="player"><div class="bgart">${art(c.art || "thali", "")}</div><div class="locked">${ic("lock")}<b>This lesson is for members</b><p style="color:#D9C9DF">Join a plan to open every lesson of every course.</p>
    <div class="hero-ctas" style="justify-content:center">${plans[0] ? `<a class="btn btn-primary btn-sm" href="#/checkout/plan/${esc((plans.find(p => p.tag) || plans[0]).id)}">Join now ${ic("arrow")}</a>` : ""}${c.price > 0 ? `<a class="btn btn-light btn-sm" href="#/checkout/course/${esc(c.id)}">Buy this course · ${inr(c.price)}</a>` : ""}</div></div></div>`;
}
/** Runs after the lesson page renders: loads the protected video + recipe. */
export async function hydrateLesson() {
  const slot = document.getElementById("player-slot");
  if (!slot || slot.dataset.ready || slot.querySelector(".player")) return;
  slot.dataset.ready = "1";
  const { cid, lid } = slot.dataset;
  const c = S.courses.find(x => x.id === cid); const l = c?.lessons.find(x => x.id === lid);
  const ct = await loadContent(cid, lid);
  if (slot.dataset.cid !== cid || slot.dataset.lid !== lid || !document.body.contains(slot)) { delete slot.dataset.ready; return; }
  if (ct.locked) { slot.innerHTML = lockedPlayer(c); return; }
  const src = videoSource(ct.video);
  const mark = esc(S.profile?.phone ? prettyPhone(S.profile.phone) : S.user?.email || "");
  slot.innerHTML = src ? `<div class="vplayer">${src.type === "iframe"
      ? `<iframe src="${esc(src.src)}" title="${esc(l.t)}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
      : `<video src="${esc(src.src)}" controls playsinline controlslist="nodownload" preload="metadata" data-cid="${esc(cid)}" data-lid="${esc(lid)}"></video>`}${mark ? `<span class="watermark" aria-hidden="true">${mark}</span>` : ""}</div>`
    : `<div class="vplayer"><div class="no-video">${ic("video")}<b>Video coming soon</b><span style="color:#D9C9DF">The academy is uploading this class. The recipe is below.</span></div></div>`;
  const v = slot.querySelector("video");
  if (v) { v.addEventListener("contextmenu", e => e.preventDefault()); v.addEventListener("ended", () => S.user && !doneMap(cid)[lid] && actions.done({ dataset: { cid, lid } })); }
  const notes = document.getElementById("notes-slot");
  if (notes) notes.innerHTML = recipeHTML(c, ct);
  if (S.user && lastSaved !== `${cid}/${lid}`) { lastSaved = `${cid}/${lid}`; setLast(cid, lid); }
}
let lastSaved = "";
function recipeHTML(c, ct) {
  const ing = ct.ing || [], steps = ct.steps || [];
  if (!ct.dish && !ing.length && !steps.length && !ct.notes) return "";
  return `<aside class="card recipe" style="--tile:${esc(c.tile)}"><div class="recipe-top"><div><span class="eyebrow">${ic("note")}Recipe card</span><h3>${esc(ct.dish || "Lesson notes")}</h3>${ct.serves ? `<p class="serves">${esc(ct.serves)}</p>` : ""}</div>${art(c.art || "thali")}</div>
    <div class="recipe-body">${ing.length ? `<div><h4>Ingredients</h4><ul class="ing">${ing.map(x => `<li><b>${esc(x.q || "As needed")}</b><span>${esc(x.n)}</span></li>`).join("")}</ul></div>` : ""}
    ${steps.length ? `<div><h4>Method</h4><ol class="method">${steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol></div>` : ""}
    ${ct.notes ? `<div><h4>Chef's notes</h4><p style="white-space:pre-line;color:var(--ink-soft);margin-top:.5rem">${esc(ct.notes)}</p></div>` : ""}</div></aside>`;
}
actions.done = async b => {
  const { cid, lid } = b.dataset;
  try {
    await markDone(cid, lid);
    const c = S.courses.find(x => x.id === cid);
    const p = courseProgress(c, { done: { ...(S.progress?.done || {}), [cid]: { ...doneMap(cid), [lid]: 1 } } });
    if (p.pct === 100) { confetti(); toast(`You finished ${c.title}! Shabash! Your certificate is ready.`); }
    else {
      toast("Lesson complete. On to the next one!");
      const next = c.lessons[c.lessons.findIndex(l => l.id === lid) + 1];
      if (next && canOpenLesson(c, next)) setTimeout(() => go(`#/learn/${cid}/${next.id}`), 600);
    }
  } catch (e) { toast(friendly(e), "bad"); }
};

/* ---------- payments ---------- */
export function viewPayments() {
  if (!S.user) return needLogin("payments");
  const list = S.myPayments.filter(p => p.status !== "created");
  return page(`<main class="wrap"><div class="page-head"><span class="eyebrow">${ic("rupee")}My account</span><h1>Payments</h1></div>${tabs("payments")}
    ${list.length ? `<div class="table-wrap"><table><thead><tr><th>Date</th><th>For</th><th class="r">Amount</th><th>Method</th><th>Reference</th><th>Status</th></tr></thead><tbody>
      ${list.map(p => `<tr><td class="num">${ftime(p.createdAt)}</td><td><b>${esc(p.itemName)}</b>${p.note ? `<span class="sub">${esc(p.note)}</span>` : ""}</td><td class="r num"><b>${inr(p.amount)}</b></td><td>${p.method === "razorpay" ? "Online" : p.method === "upi" ? "UPI" : p.method === "cash" ? "Cash" : esc(p.method || "")}</td><td class="mono">${esc(p.utr || p.razorpay?.paymentId || "—")}</td><td>${payChip(p)}</td></tr>`).join("")}
    </tbody></table></div>` : `<div class="empty-state">${art("thali")}<b>No payments yet</b><p>When you join a plan, your receipts show up here.</p><a class="btn btn-primary" href="#/" data-then="fees">See plans</a></div>`}
  </main>`);
}

/* ---------- notifications ---------- */
export function viewNotifications() {
  if (!S.user) return needLogin("notifications");
  const seen = S.profile?.seenAt || 0;
  const all = [...S.notes.mine, ...S.notes.all].sort((a, b) => b.createdAt - a.createdAt);
  setTimeout(markSeen, 1500);
  return page(`<main class="wrap"><div class="page-head"><span class="eyebrow">${ic("bell")}My account</span><h1>Notifications</h1></div>${tabs("notifications")}
    ${all.length ? `<div class="note-list">${all.map(n => `<div class="note ${n.createdAt > seen ? "unread" : ""}">${ic(n.to === "all" ? "star" : "bell")}<div><b>${esc(n.title)}</b><p>${esc(n.body)}</p><small class="muted">${ftime(n.createdAt)}</small></div>${n.link ? `<a class="btn btn-ghost btn-sm" href="${esc(n.link)}">Open</a>` : ""}</div>`).join("")}</div>`
      : `<div class="empty-state">${art("thali")}<b>No notifications yet</b><p>Payment updates and news from the academy show up here.</p></div>`}
  </main>`);
}

/* ---------- profile ---------- */
export function viewProfile() {
  if (!S.user) return needLogin("profile");
  const p = S.profile || {};
  const pwLogin = S.user.providerData.some(x => x.providerId === "password");
  return page(`<main class="wrap"><div class="page-head"><span class="eyebrow">${ic("user")}My account</span><h1>Profile</h1></div>${tabs("profile")}
    <div class="ed-grid">
      <form class="card form" data-form="profile" novalidate><h2 style="font-size:1.2rem;font-weight:800">Your details</h2>
        <div class="field"><label for="pf-name">Full name</label><input class="input" id="pf-name" name="name" value="${esc(p.name || S.user.displayName || "")}" maxlength="80" required><span class="hint">This name is printed on your certificates.</span></div>
        <div class="form-row"><div class="field"><label for="pf-phone">Mobile number</label><input class="input" id="pf-phone" name="phone" inputmode="numeric" value="${esc(p.phone || "")}"></div><div class="field"><label for="pf-city">City</label><input class="input" id="pf-city" name="city" value="${esc(p.city || "")}" maxlength="60"></div></div>
        <div class="field"><label>Email</label><input class="input" value="${esc(S.user.email || "")}" disabled></div>
        <p class="form-msg bad" data-err hidden></p><div><button class="btn btn-primary" type="submit">${ic("check")}Save</button></div></form>
      ${pwLogin ? `<form class="card form" data-form="password" novalidate><h2 style="font-size:1.2rem;font-weight:800">Change password</h2>
        <div class="field"><label for="pw-cur">Current password</label><input class="input" id="pw-cur" name="current" type="password" autocomplete="current-password"></div>
        <div class="field"><label for="pw-new">New password</label><input class="input" id="pw-new" name="next" type="password" autocomplete="new-password" minlength="6"></div>
        <p class="form-msg bad" data-err hidden></p><div><button class="btn btn-ghost" type="submit">Update password</button></div></form>` : ""}
    </div></main>`);
}
const setErr = (f, msg, cls = "bad") => { const el = f.querySelector("[data-err]"); el.className = "form-msg " + cls; el.textContent = msg; el.hidden = !msg; };
forms.profile = async f => {
  const name = f.elements.name.value.trim();
  if (!name) return setErr(f, "Please enter your name.");
  if (f.elements.phone.value && digits(f.elements.phone.value).length < 10) return setErr(f, "Enter a 10-digit mobile number.");
  try { await saveProfile({ name, phone: f.elements.phone.value, city: f.elements.city.value }); setErr(f, ""); toast("Profile saved."); } catch (e) { setErr(f, friendly(e)); }
};
forms.password = async f => {
  if (f.elements.next.value.replace(/\s/g, "").length < 6) return setErr(f, "Use at least 6 characters for the new password.");
  try { await changePassword(f.elements.current.value, f.elements.next.value); f.reset(); setErr(f, ""); toast("Password updated."); } catch (e) { setErr(f, friendly(e)); }
};

/* ---------- certificate ---------- */
export function viewCertificate(cid) {
  if (!S.user) return needLogin(`certificate/${cid}`);
  const c = S.courses.find(x => x.id === cid);
  const done = c && courseProgress(c).pct === 100 && c.lessons.length;
  if (!c || !done || S.settings.certificates === false) return page(`<main class="wrap"><div class="empty-state" style="margin-top:2rem">${art(c?.art || "thali")}<b>Certificate not ready yet</b><p>Finish every lesson of the course to get your certificate.</p><a class="btn btn-primary" href="#/dashboard">My classes</a></div></main>`);
  const doneAt = Math.max(...Object.values(doneMap(cid)).map(Number).filter(Boolean));
  const no = `SKCA-${cid.slice(0, 3).toUpperCase()}-${S.user.uid.slice(0, 5).toUpperCase()}`;
  const s = S.settings;
  return page(`<main class="wrap cert-page"><div class="cert-actions"><a class="btn btn-ghost btn-sm" href="#/dashboard">${ic("back")}My classes</a><button class="btn btn-primary btn-sm" data-action="print">${ic("award")}Download / Print</button><span class="muted" style="align-self:center;font-size:.9rem">Choose “Save as PDF” in the print window to download.</span></div>
    <div class="cert"><div class="toran">${TORAN}</div>
      <div class="brandline">${esc(s.hi)}</div>
      <div class="title">Certificate of Completion</div>
      <div class="lead">This certifies that</div>
      <div class="name">${esc(S.profile?.name || S.user.displayName || "Student")}</div>
      <div class="lead">has successfully completed the course</div>
      <div class="course">${esc(c.title)}${c.hi ? ` · ${esc(c.hi)}` : ""}</div>
      <div class="lead">${c.lessons.length} video lessons · ${hrs(c.lessons.reduce((a, l) => a + Number(l.dur || 0), 0))} of training at ${esc(s.name)}</div>
      <div class="foot"><div class="sig"><b>${esc(s.chef?.name || s.name)}</b>${esc(s.chef?.name ? (s.chef.title || "Chef & Founder") : "Academy")}</div><div class="seal">SHRI<br>KARNI<br>✦</div><div class="sig" style="text-align:right"><b>${fdate(doneAt)}</b>Certificate no. ${esc(no)}</div></div>
    </div></main>`);
}
actions.print = () => window.print();
