// Public website: header/footer, home, courses, course page, login/register, checkout.
import { S, canOpenCourse, canOpenLesson, accessOf, courseProgress, register, login, googleLogin, resetPassword, logout, sendEnquiry, submitUpiPayment, gatewayStatus, createOrder, verifyPayment, friendly } from "./data.js";
import { esc, inr, fdate, digits, prettyPhone, hrs, ic, avatar, cover, markHTML, toast, copyText, qrSVG, confetti, smooth } from "./ui.js";

export const go = h => { if (location.hash !== h) location.hash = h; else window.dispatchEvent(new HashChangeEvent("hashchange")); };
export const actions = {}, forms = {};
const ST = () => S.settings;
const shortName = () => ST().name.replace(/\s*chef academy\s*$/i, "") || ST().name;
const waLink = (text = "") => `https://wa.me/${digits(ST().whatsapp || ST().phone).replace(/^0/, "91")}${text ? "?text=" + encodeURIComponent(text) : ""}`;
export const unreadCount = () => { const seen = S.profile?.seenAt || 0; return [...S.notes.mine, ...S.notes.all].filter(n => n.createdAt > seen).length; };
export const activePlans = () => S.plans.filter(p => p.active !== false);

/* ---------- chrome ---------- */
export function header() {
  const s = ST(), u = S.user, unread = u ? unreadCount() : 0;
  const name = S.profile?.name || u?.displayName || "";
  return `${s.announcement ? `<div class="announce"><div class="wrap">${ic("star")}<span>${esc(s.announcement)}</span></div></div>` : ""}
  <header class="site-head"><div class="wrap head-row">
    <a class="brand" href="#/" aria-label="${esc(s.name)} home">${markHTML(s.logo)}<span><b>${esc(shortName())}</b><small>${shortName() !== s.name ? "Chef Academy" : esc(s.tagline)}</small></span></a>
    <nav class="head-nav" aria-label="Website sections"><button data-scroll="courses">Courses</button><button data-scroll="fees">Fees</button><button data-scroll="how">How it works</button><button data-scroll="faq">FAQ</button><button data-scroll="contact">Contact</button></nav>
    <div class="head-cta">${u ? `
      <a class="icon-btn" href="#/notifications" aria-label="Notifications${unread ? `, ${unread} new` : ""}">${ic("bell")}${unread ? `<i>${unread}</i>` : ""}</a>
      <div class="menu"><button class="btn btn-soft btn-sm" data-action="menu" aria-expanded="false">${ic("user")}<span>${esc(name.split(" ")[0] || "Account")}</span></button>
        <div class="menu-pop" hidden><div class="who"><b>${esc(name || "Student")}</b><small>${esc(u.email || "")}</small></div>
          ${S.isAdmin ? `<a href="#/admin">${ic("grid")}Admin panel</a>` : ""}
          <a href="#/dashboard">${ic("book")}My classes</a><a href="#/payments">${ic("rupee")}My payments</a><a href="#/profile">${ic("user")}Profile</a>
          <button data-action="logout">${ic("back")}Log out</button></div></div>
      <a class="btn btn-primary btn-sm hide-sm" href="#/dashboard">My classes</a>` : `
      <a class="btn btn-soft btn-sm" href="#/login">${ic("user")}<span>Log in</span></a><a class="btn btn-primary btn-sm" href="#/register">Join now</a>`}
    </div>
  </div></header>`;
}
export function footer() {
  const s = ST(), so = s.socials || {};
  const social = [["Instagram", so.instagram], ["YouTube", so.youtube], ["Facebook", so.facebook]].filter(x => x[1]);
  return `<footer class="site-foot"><div class="wrap">
    <div class="foot-top">
      <div class="foot-word">${esc(shortName())}<span class="hi">${esc(s.hi)}</span></div>
      <div class="foot-col"><h4>Learn</h4><button data-scroll="courses">Courses</button><button data-scroll="fees">Fees</button><button data-scroll="faq">Questions</button><a href="#/dashboard">My classes</a><a href="#/admin">Admin</a></div>
      <div class="foot-col"><h4>Contact</h4><a href="tel:${esc(digits(s.phone))}">${esc(prettyPhone(s.phone))}</a><a href="${waLink()}" target="_blank" rel="noopener">WhatsApp</a>${s.email ? `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : ""}${social.map(([n, l]) => `<a href="${esc(l)}" target="_blank" rel="noopener">${n}</a>`).join("")}</div>
    </div>
    <div class="foot-copy"><span>© ${new Date().getFullYear()} ${esc(s.name)}</span><span>${esc(s.timings)}</span></div>
  </div></footer>
  <a class="wa-float" href="${waLink(`Namaste, I want to know about ${s.name} cooking classes.`)}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">${ic("chat")}</a>`;
}
export const page = body => header() + body + footer();
const emptyBox = (icon, title, text, cta = "") => `<div class="empty-state">${ic(icon)}<b>${title}</b>${text ? `<p>${text}</p>` : ""}${cta}</div>`;
export { emptyBox };

/* ---------- home ---------- */
export function viewHome(ui) {
  const s = ST(), cs = S.courses, lessons = cs.reduce((a, c) => a + c.lessons.length, 0);
  const plans = activePlans(), monthly = plans.find(p => p.months === 1) || plans[0];
  const levels = ["All", ...new Set(cs.map(c => c.level).filter(Boolean))];
  if (!levels.includes(ui.level)) ui.level = "All";
  const shown = cs.filter(c => ui.level === "All" || c.level === ui.level);
  const pc = cs[0] || { title: "Rajasthani Rasoi", hi: "राजस्थानी रसोई", lessons: [] };
  const pl = pc.lessons.slice(0, 3);
  const chef = s.chef || {};
  return page(`
  <section class="hero"><div class="wrap hero-grid">
    <div class="hero-copy">
      <span class="kicker"><i></i>${esc(s.tagline)} · in Hindi</span>
      <h1>Cook like a <em>chef.</em><br>From your kitchen.</h1>
      <p class="hi-line">${esc(s.heroTitle1)} ${esc(s.heroTitle2)}</p>
      <p class="hero-lede">${esc(s.heroText)}</p>
      <div class="hero-ctas">${monthly ? `<a class="btn btn-primary btn-lg" href="#/checkout/plan/${esc(monthly.id)}">Start for ${inr(monthly.price)}${monthly.months === 1 ? "/month" : ""} ${ic("arrow")}</a>` : `<a class="btn btn-primary btn-lg" href="#/register">Join now ${ic("arrow")}</a>`}<button class="btn btn-ghost btn-lg" data-action="free-lesson">${ic("play")}Watch a free lesson</button></div>
      <div class="hero-call">${ic("phone")}Call or WhatsApp <b>${esc(prettyPhone(s.phone))}</b><button class="copy-chip" data-copy="${esc(s.phone)}" data-label="Number">${ic("copy")}Copy</button></div>
      <dl class="trust"><div><dt>courses</dt><dd class="num">${cs.length}</dd></div><div><dt>video lessons</dt><dd class="num">${lessons}</dd></div><div><dt>recipe cards</dt><dd class="num">${lessons}</dd></div><div><dt>language</dt><dd>हिंदी</dd></div></dl>
    </div>
    <div class="preview" aria-hidden="true">
      <div class="pv-card"><div class="pv-bar"><i></i><i></i><i></i><span>${esc(pc.title)}</span></div>
        <div class="pv-video"><span class="pv-play">${ic("play")}</span><span class="big-hi"><small>Lesson 2</small>${esc(pl[1]?.t || pc.hi)}</span></div>
        <div class="pv-list">${(pl.length ? pl : [{ t: "Masala basics" }, { t: "Dal Baati Churma" }, { t: "Gatte ki Sabzi" }]).map((l, i) => `<div class="${i === 1 ? "now" : ""}"><i class="${i === 0 ? "done" : ""}">${i === 0 ? "✓" : i + 1}</i><span>${esc(l.t)}</span><span class="t">${l.dur ? l.dur + " min" : ""}</span></div>`).join("")}</div>
        <div class="pv-prog"><b></b></div></div>
      ${monthly ? `<div class="pv-float price"><b>${inr(monthly.price)}</b><small>${monthly.months === 1 ? "per month · all courses" : `${monthly.months} months`}</small></div>` : ""}
      <div class="pv-float recipe">${ic("note")}<div>Recipe card<small>with every lesson</small></div></div>
    </div>
  </div></section>

  <section class="section" id="courses"><div class="wrap">
    <div class="sec-head"><div><span class="hi">कोर्स</span><h2>What will you cook first?</h2></div>
      ${levels.length > 2 ? `<div class="filters" role="group" aria-label="Filter by level">${levels.map(l => `<button data-level="${esc(l)}" aria-pressed="${ui.level === l}">${esc(l)}</button>`).join("")}</div>` : ""}</div>
    ${shown.length ? `<div class="course-grid">${shown.map(courseCard).join("")}</div>` : emptyBox("book", "Courses are on the way", `The academy is adding its first classes. Call ${esc(prettyPhone(s.phone))} to know more.`)}
  </div></section>

  <section class="section band-mint"><div class="wrap">
    <div class="sec-head"><div><span class="hi">क्या मिलेगा</span><h2>Everything you need to learn</h2></div></div>
    <div class="bento">
      <div class="big">${ic("video")}<b>Step-by-step video classes in Hindi</b><p>Watch on your phone or laptop. Pause, replay and cook along at your own speed, as many times as you like.</p></div>
      <div>${ic("note")}<b>Recipe card</b><p>Exact quantities in katori, grams and spoons, plus the method.</p></div>
      <div>${ic("chat")}<b>WhatsApp help</b><p>Stuck on a step? Send a photo and ask the academy.</p></div>
      <div>${ic("check")}<b>Track progress</b><p>Mark lessons done and pick up where you left off.</p></div>
      <div>${ic("award")}<b>Certificate</b><p>Finish a course and download your certificate.</p></div>
      <div>${ic("lock")}<b>Free demo lessons</b><p>Try a class before you join. No card needed.</p></div>
      <div>${ic("phone")}<b>Works on any phone</b><p>Add it to your home screen like an app.</p></div>
    </div>
  </div></section>

  ${plans.length ? `<section class="section" id="fees"><div class="wrap">
    <div class="sec-head"><div><span class="hi">फीस</span><h2>One fee. Every course.</h2></div><p>Each plan opens all courses for its whole period. Renew any time; extra time is added on top.</p></div>
    <div class="plans">${plans.map(planCard).join("")}</div>
    <p class="band-note">${ic("shield")}You pay the academy directly. Your classes open as soon as the payment is confirmed.</p>
  </div></section>` : `<span id="fees"></span>`}

  <section class="section band-mint" id="how"><div class="wrap">
    <div class="sec-head"><div><span class="hi">कैसे जुड़ें</span><h2>Start in four steps</h2></div></div>
    <ol class="steps">${[["Create your account", "Name, mobile number and email. Takes a minute."], ["Choose a plan", "Monthly, or a longer plan for the full course."], ["Pay the academy", "Scan the UPI QR, or pay online where available."], ["Start cooking", "Every lesson and recipe opens in your account."]].map(([t, d]) => `<li><b>${t}</b><p>${d}</p></li>`).join("")}</ol>
  </div></section>

  ${chef.name ? `<section class="section" id="about"><div class="wrap chef">
    ${chef.photo ? `<img class="chef-photo" src="${esc(chef.photo)}" alt="${esc(chef.name)}">` : `<div class="chef-ph" aria-hidden="true">श्री</div>`}
    <div class="chef-info"><span class="eyebrow">${ic("hat")}Your chef</span><h3>${esc(chef.name)}</h3>${chef.title ? `<p class="role">${esc(chef.title)}${chef.years ? ` · ${esc(chef.years)} years of experience` : ""}</p>` : chef.years ? `<p class="role">${esc(chef.years)} years of experience</p>` : ""}<p class="bio">${esc(chef.bio)}</p></div>
  </div>${s.gallery?.length ? `<div class="wrap"><div class="gallery">${s.gallery.slice(0, 8).map(g => `<img src="${esc(g)}" alt="Academy photo" loading="lazy">`).join("")}</div></div>` : ""}</section>`
  : s.gallery?.length ? `<section class="section"><div class="wrap"><div class="sec-head"><div><span class="hi">झलक</span><h2>Inside the academy</h2></div></div><div class="gallery">${s.gallery.slice(0, 8).map(g => `<img src="${esc(g)}" alt="Academy photo" loading="lazy">`).join("")}</div></div></section>` : ""}

  ${S.reviews.length ? `<section class="section"><div class="wrap"><div class="sec-head"><div><span class="hi">स्टूडेंट्स की राय</span><h2>What students say</h2></div></div>
    <div class="real-reviews">${S.reviews.slice(0, 6).map(r => `<div class="rv">${r.rating ? `<span class="stars" aria-label="${r.rating} out of 5">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span>` : ""}<p>“${esc(r.text)}”</p><div class="by">${r.photo ? `<img src="${esc(r.photo)}" alt="">` : avatar(r.name || "?")}<div>${esc(r.name)}<small>${esc(r.city || "")}</small></div></div></div>`).join("")}</div></div></section>` : ""}

  <section class="section" id="faq"><div class="wrap faq-grid">
    <div style="display:grid;gap:1.25rem;align-content:start"><div class="sec-head" style="margin:0"><div><span class="hi">सवाल-जवाब</span><h2>Questions</h2></div></div>
      <div class="help-card"><h3>Still have a question?</h3><p>Call or WhatsApp the academy. We reply during class hours.</p><b style="font-size:1.3rem;user-select:all">${esc(prettyPhone(s.phone))}</b><a class="btn btn-sm btn-primary" href="${waLink()}" target="_blank" rel="noopener">${ic("chat")}WhatsApp us</a></div></div>
    <div class="faq">${(s.faqs || []).map((f, i) => `<details ${i ? "" : "open"}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("")}</div>
  </div></section>

  <section class="section" id="contact" style="padding-top:0"><div class="wrap">
    <div class="sec-head"><div><span class="hi">संपर्क</span><h2>Talk to the academy</h2></div></div>
    <div class="contact"><div class="contact-card">
        <div class="c-row">${ic("phone")}<div><span class="lbl">Call or WhatsApp</span><b style="user-select:all">${esc(prettyPhone(s.phone))}</b><div class="c-actions"><a class="btn btn-sm wa" href="${waLink()}" target="_blank" rel="noopener">${ic("chat")}WhatsApp</a><a class="copy-chip" href="tel:${esc(digits(s.phone))}">${ic("phone")}Call</a></div></div></div>
        <div class="c-row">${ic("clock")}<div><span class="lbl">Class timings</span><b>${esc(s.timings)}</b></div></div>
        ${s.address ? `<div class="c-row">${ic("pin")}<div><span class="lbl">Address</span><b>${esc(s.address)}</b>${s.mapLink ? `<div class="c-actions"><a class="copy-chip" href="${esc(s.mapLink)}" target="_blank" rel="noopener">${ic("pin")}Open in Maps</a></div>` : ""}</div></div>` : ""}
        ${s.email ? `<div class="c-row">${ic("chat")}<div><span class="lbl">Email</span><b>${esc(s.email)}</b></div></div>` : ""}
      </div>
      <form class="card form" data-form="enquiry" novalidate>
        <div><h3 style="font-size:1.4rem;font-weight:800">Send an enquiry</h3><p class="muted" style="margin-top:.2rem">The academy calls you back.</p></div>
        <div class="form-row"><div class="field"><label for="eq-name">Name</label><input class="input" id="eq-name" name="name" autocomplete="name" required maxlength="80"></div>
          <div class="field"><label for="eq-phone">Mobile number</label><input class="input" id="eq-phone" name="phone" inputmode="numeric" autocomplete="tel" required></div></div>
        <div class="field"><label for="eq-msg">Message</label><textarea class="textarea" id="eq-msg" name="msg" maxlength="1000" placeholder="Which course are you interested in?"></textarea></div>
        <p class="form-msg bad" data-err hidden></p>
        <div><button class="btn btn-primary" type="submit">Send enquiry ${ic("arrow")}</button></div>
      </form></div>
  </div></section>`);
}
export function courseCard(c) {
  const free = c.isFree || c.lessons.some(l => l.free);
  const prog = S.user ? courseProgress(c) : null;
  const tags = `<div class="cover-tags"><span class="ttag">${esc(c.level || "All levels")}</span>${c.isFree ? `<span class="ttag free">Free course</span>` : free ? `<span class="ttag free">Free lesson</span>` : ""}${canOpenCourse(c) && !c.isFree && S.user ? `<span class="ttag">Unlocked</span>` : ""}</div>`;
  return `<article class="course-card">${cover(c, "", tags)}
    <div class="course-body"><h3><a class="stretch" href="#/course/${esc(c.id)}">${esc(c.title)}</a></h3><p>${esc(c.blurb || "")}</p>
      ${prog && prog.n ? `<span class="progress"><i style="width:${prog.pct}%"></i></span>` : ""}
      <div class="course-foot"><div class="meta num"><span>${ic("video")}${c.lessons.length} lessons</span><span>${ic("clock")}${hrs(c.lessons.reduce((a, l) => a + Number(l.dur || 0), 0))}</span>${c.price > 0 && !c.isFree ? `<span>${ic("tag")}${inr(c.price)}</span>` : ""}</div><span class="go-circle">${ic("arrow")}</span></div></div>
  </article>`;
}
function planCard(p) {
  const featured = !!p.tag;
  return `<div class="plan ${featured ? "featured" : ""}">${featured ? `<span class="badge-top">${esc(p.tag)}</span>` : ""}
    <h3>${esc(p.name)}<span class="hi">${esc(p.hi || "")}</span></h3>
    <div class="price"><b class="num">${inr(p.price)}</b><span>${p.months === 1 ? "/ month" : `for ${p.months} months`}</span></div>
    <ul class="ticks">${(p.features || []).map(f => `<li>${ic("check")}<span>${esc(f)}</span></li>`).join("")}</ul>
    <a class="btn ${featured ? "btn-primary" : "btn-ghost"} btn-block btn-lg" href="#/checkout/plan/${esc(p.id)}">Choose ${esc(p.name)} ${ic("arrow")}</a>
  </div>`;
}

/* ---------- course page ---------- */
export function viewCourse(id) {
  const c = S.courses.find(x => x.id === id);
  if (!c) return page(`<main class="wrap" style="padding-top:2rem">${emptyBox("book", "Course not found", "It may have been renamed or removed.", `<a class="btn btn-primary" href="#/">See all courses</a>`)}</main>`);
  const open = canOpenCourse(c), a = accessOf(S.access);
  const freeIdx = c.lessons.findIndex(l => l.free);
  const plans = activePlans();
  const prog = S.user ? courseProgress(c) : null;
  const until = c.isFree ? 0 : a.courses[c.id] || a.allUntil;
  return page(`<main class="wrap">
    <div class="crumb"><a href="#/" data-then="courses">${ic("back")} All courses</a><span>/</span><span>${esc(c.title)}</span></div>
    <div class="ct-grid">
      <div class="ct-copy">
        <span class="hi">${esc(c.hi || "")}</span><h1>${esc(c.title)}</h1><p>${esc(c.blurb || "")}</p>
        <div class="pills num"><span>${ic("video")}${c.lessons.length} lessons</span><span>${ic("clock")}${hrs(c.lessons.reduce((s, l) => s + Number(l.dur || 0), 0))}</span><span>${ic("lang")}Hindi</span><span>${ic("award")}${esc(c.level || "All levels")}</span></div>
        ${open ? `<div class="hero-ctas"><a class="btn btn-primary btn-lg" href="#/learn/${esc(c.id)}">${ic("play")}${prog?.n ? "Continue learning" : "Start learning"}</a>${until && until < 4e12 ? `<span class="access-pill">${ic("check")}Open till ${fdate(until)}</span>` : c.isFree ? `<span class="access-pill">${ic("check")}Free course</span>` : `<span class="access-pill">${ic("check")}Unlocked</span>`}</div>`
          : `<div class="hero-ctas">${plans[0] ? `<a class="btn btn-primary btn-lg" href="#/checkout/plan/${esc((plans.find(p => p.tag) || plans[0]).id)}">Join to unlock ${ic("arrow")}</a>` : ""}${freeIdx >= 0 ? `<a class="btn btn-ghost btn-lg" href="#/learn/${esc(c.id)}/${esc(c.lessons[freeIdx].id)}">${ic("play")}Watch free lesson</a>` : ""}</div>`}
        ${prog?.n ? `<div style="width:min(100%,420px)"><div class="muted num" style="font-weight:700;font-size:.9rem">${prog.n} of ${prog.total} lessons done · ${prog.pct}%</div><span class="progress"><i style="width:${prog.pct}%"></i></span></div>` : ""}
      </div>
      ${cover(c, "ct-cover")}
    </div>
    <div class="two-col">
      <div class="card"><div class="card-h"><h2>What you'll cook</h2>${c.lessons.some(l => l.free) ? `<span class="chip ok">${c.lessons.filter(l => l.free).length} free</span>` : ""}</div>
        <ol class="lessons">${c.lessons.map((l, i) => { const ok = canOpenLesson(c, l), dn = S.progress?.done?.[c.id]?.[l.id]; return `<li class="lesson"><span class="idx num ${dn ? "done" : ""}">${dn ? ic("check") : i + 1}</span><span><span class="t">${esc(l.t)}</span><span class="d num">${ic("clock")}${l.dur || 0} min${l.free && !open ? ` <span class="chip ok">Free</span>` : ""}</span></span>${ok ? `<a class="btn btn-ghost btn-sm" href="#/learn/${esc(c.id)}/${esc(l.id)}">${ic("play")}${l.free && !open ? "Preview" : "Watch"}</a>` : `<span class="lock">${ic("lock")}Members</span>`}</li>`; }).join("") || `<li class="muted">Lessons are coming soon.</li>`}</ol>
        ${c.about ? `<div style="margin-top:1.25rem;border-top:1px dashed var(--line);padding-top:1rem"><h3 style="font-size:1.1rem;font-weight:800;margin-bottom:.4rem">About this course</h3><p class="muted" style="white-space:pre-line">${esc(c.about)}</p></div>` : ""}
      </div>
      <aside style="display:grid;gap:1rem;align-content:start">
        ${!open && !c.isFree ? `<div class="buy-box"><span class="eyebrow">${ic("tag")}Ways to unlock</span>
          ${plans.map(p => `<div class="row"><div><b>${esc(p.name)} plan</b><div class="muted" style="font-size:.88rem">All courses · ${p.months === 1 ? "1 month" : p.months + " months"}</div></div><a class="btn btn-primary btn-sm" href="#/checkout/plan/${esc(p.id)}">${inr(p.price)}</a></div>`).join("")}
          ${c.price > 0 ? `<div class="row" style="border-top:1px dashed var(--line);padding-top:.9rem"><div><b>Only this course</b><div class="muted" style="font-size:.88rem">${c.accessMonths ? c.accessMonths + " months access" : "Lifetime access"}</div></div><a class="btn btn-ghost btn-sm" href="#/checkout/course/${esc(c.id)}">${inr(c.price)}</a></div>` : ""}
        </div>` : ""}
        <div class="card"><h3 style="font-size:1.15rem;font-weight:800;display:flex;gap:.5rem;align-items:center">${ic("note")}Recipe card with every lesson</h3><p class="muted" style="margin-top:.4rem">Ingredients in katori, grams and spoons, with the full method, right under each video.</p></div>
      </aside>
    </div>
  </main>`);
}

/* ---------- auth pages ---------- */
const authShell = (inner, title = "Learn to cook like a chef.") => page(`<main class="auth"><div class="auth-side"><span class="hi">${esc(ST().heroTitle2)}</span><h2>${esc(title)}</h2>
  <ul><li>${ic("video")}Video classes in Hindi</li><li>${ic("note")}Recipe card with every lesson</li><li>${ic("award")}Certificate when you finish</li><li>${ic("play")}Free demo lessons, no payment needed</li></ul></div><div class="auth-form">${inner}</div></main>`);
const pw = (id, label, auto) => `<div class="field"><label for="${id}">${label}</label><div class="pw-wrap"><input class="input" id="${id}" name="password" type="password" autocomplete="${auto}" required minlength="6"><button type="button" data-action="peek" aria-label="Show password">${ic("eye")}</button></div></div>`;
export function viewLogin(next) {
  if (S.user) { go(next ? "#/" + next : "#/dashboard"); return ""; }
  return authShell(`<form class="auth-card" data-form="login" data-next="${esc(next || "")}" novalidate>
    <span class="eyebrow">${ic("user")}Welcome back</span><h1>Log in</h1><p class="sub">Continue your cooking classes.</p>
    <div class="field"><label for="li-email">Email</label><input class="input" id="li-email" name="email" type="email" autocomplete="email" required></div>
    ${pw("li-pass", "Password", "current-password")}
    <p class="form-msg bad" data-err hidden></p>
    <button class="btn btn-primary btn-lg btn-block" type="submit">Log in ${ic("arrow")}</button>
    <div class="divider">or</div><button type="button" class="btn btn-google btn-lg btn-block" data-action="google" data-next="${esc(next || "")}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 01-2.2 3.3v2.7h3.6c2-1.9 3.2-4.7 3.2-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0012 23z"/><path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 010-4.2V7.1H2.1a11 11 0 000 9.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.2 1.6l3.1-3.1A11 11 0 002.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>Continue with Google</button>
    <div class="small-links"><a href="#/forgot">Forgot password?</a><a href="#/register${next ? "?next=" + encodeURIComponent(next) : ""}">New here? Create account</a></div>
  </form>`);
}
export function viewRegister(next) {
  if (S.user) { go(next ? "#/" + next : "#/dashboard"); return ""; }
  return authShell(`<form class="auth-card" data-form="register" data-next="${esc(next || "")}" novalidate>
    <span class="eyebrow">${ic("hat")}Join the academy</span><h1>Create your account</h1><p class="sub">Free to sign up. Watch free lessons straight away.</p>
    <div class="field"><label for="rg-name">Full name</label><input class="input" id="rg-name" name="name" autocomplete="name" required maxlength="80"></div>
    <div class="form-row"><div class="field"><label for="rg-phone">Mobile number</label><input class="input" id="rg-phone" name="phone" inputmode="numeric" autocomplete="tel" required></div>
      <div class="field"><label for="rg-city">City</label><input class="input" id="rg-city" name="city" autocomplete="address-level2" maxlength="60"></div></div>
    <div class="field"><label for="rg-email">Email</label><input class="input" id="rg-email" name="email" type="email" autocomplete="email" required><span class="hint">You log in with this email. Password reset links go here too.</span></div>
    ${pw("rg-pass", "Password", "new-password")}
    <p class="form-msg bad" data-err hidden></p>
    <button class="btn btn-primary btn-lg btn-block" type="submit">Create account ${ic("arrow")}</button>
    <div class="small-links"><span class="muted">Already have an account?</span><a href="#/login${next ? "?next=" + encodeURIComponent(next) : ""}">Log in</a></div>
  </form>`, "Create a free account and watch the free lessons today.");
}
export function viewForgot() {
  return authShell(`<form class="auth-card" data-form="forgot" novalidate>
    <span class="eyebrow">${ic("lock")}Password help</span><h1>Reset your password</h1><p class="sub">We'll email you a link to set a new password.</p>
    <div class="field"><label for="fg-email">Email</label><input class="input" id="fg-email" name="email" type="email" autocomplete="email" required></div>
    <p class="form-msg" data-err hidden></p>
    <button class="btn btn-primary btn-lg btn-block" type="submit">Send reset link</button>
    <div class="small-links"><a href="#/login">Back to log in</a><span class="muted">Signed up with mobile only? Call ${esc(prettyPhone(ST().phone))}</span></div>
  </form>`);
}

/* ---------- checkout ---------- */
const upiLink = (amount, note) => { const e = encodeURIComponent; return `upi://pay?pa=${e(ST().upi)}&pn=${e(ST().payee || ST().name)}&am=${Number(amount).toFixed(2)}&cu=INR&tn=${e(note)}`; };
export function viewCheckout(kind, id, ui) {
  const next = `checkout/${kind}/${id}`;
  if (!S.user) { go(`#/login?next=${encodeURIComponent(next)}`); return ""; }
  const item = kind === "plan" ? S.plans.find(p => p.id === id && p.active !== false) : S.courses.find(c => c.id === id && c.price > 0);
  if (!item) return page(`<main class="wrap" style="padding-top:2rem">${emptyBox("tag", "This plan isn't available", "It may have been changed. Pick one from the fees section.", `<a class="btn btn-primary" href="#/" data-then="fees">See fees</a>`)}</main>`);
  if (ui.paid) return page(`<main class="wrap">${paidView(ui.paid)}</main>`);
  const name = kind === "plan" ? `${item.name} plan` : item.title;
  const months = kind === "plan" ? item.months : Number(item.accessMonths || 0);
  const a = accessOf(S.access);
  const current = kind === "plan" ? a.allUntil : a.courses[item.id] || a.allUntil;
  const gw = S.gateway, upi = !!ST().upi;
  const sub = kind === "plan" ? `All courses · ${months === 1 ? "1 month" : months + " months"} of access` : `${item.title} · ${months ? months + " months" : "lifetime"} access`;
  const pendingSame = S.myPayments.find(p => p.status === "pending" && p.itemId === item.id);
  return page(`<main class="wrap">
    <div class="page-head"><span class="eyebrow">${ic("hat")}Checkout</span><h1>${esc(name)}</h1><p>${esc(sub)}</p></div>
    ${current ? `<div class="notice wait" style="margin:0 0 1rem"><p>${ic("info")}You already have access till ${fdate(current)}. Paying again adds ${months ? (months === 1 ? "1 month" : months + " months") : "lifetime access"} on top.</p></div>` : ""}
    ${pendingSame ? `<div class="notice wait" style="margin:0 0 1rem"><p>${ic("clock")}Your UPI payment of ${inr(pendingSame.amount)} (UTR ${esc(pendingSame.utr)}) is waiting for the academy to confirm it.</p></div>` : ""}
    <div class="co-grid"><div class="steps-col">
      ${gw === null ? `<section class="step-card"><div class="boot" style="min-height:120px"><div class="spinner"></div>Checking payment options…</div></section>` : ""}
      ${gw?.enabled ? `<section class="step-card"><div class="step-head"><span class="step-num">${ic("shield")}</span><div><h2>Pay online</h2><p>UPI, debit/credit card, netbanking or wallet. Access opens instantly.</p></div></div>
        <div class="apps"><span>PhonePe</span><span>Google Pay</span><span>Paytm</span><span>Cards</span><span>Netbanking</span></div>
        <button class="btn btn-primary btn-lg btn-block" data-action="pay-online" data-kind="${kind}" data-id="${esc(item.id)}">${ic("shield")}Pay ${inr(item.price)} securely</button>
        <p class="hint">Payments are processed by Razorpay. The academy never sees your card details.</p></section>` : ""}
      ${upi ? `<section class="step-card"><div class="step-head"><span class="step-num">${ic("qr")}</span><div><h2>${gw?.enabled ? "Or scan & pay by UPI" : "Pay by UPI"}</h2><p>Pay the academy directly, then enter the reference number. Access opens once the academy confirms.</p></div></div>
        <div class="upi-box"><div class="qr-frame" role="img" aria-label="UPI QR code for ${inr(item.price)}">${qrSVG(upiLink(item.price, "SKCA " + name))}</div>
          <div style="display:grid;gap:.55rem;min-width:0"><span class="muted" style="font-weight:700">Pay exactly</span><span class="upi-amt num">${inr(item.price)}</span><span>to <b>${esc(ST().payee || ST().name)}</b></span>
            <div class="upi-id"><span class="mono">${esc(ST().upi)}</span><button type="button" class="copy-light" data-copy="${esc(ST().upi)}" data-label="UPI ID">${ic("copy")}Copy</button></div>
            <a href="${esc(upiLink(item.price, "SKCA " + name))}" class="btn btn-ghost btn-sm" style="justify-self:start">${ic("phone")}On a phone? Open UPI app</a></div></div>
        <form class="form" data-form="upi" data-kind="${kind}" data-id="${esc(item.id)}" novalidate>
          <div class="field"><label for="co-utr">UPI reference number (UTR)</label><input class="input mono" id="co-utr" name="utr" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="12 digits" required><span class="hint">Open the payment in your UPI app. The 12-digit number is shown as UTR or UPI Ref No.</span></div>
          <div class="field"><label for="co-proof">Payment screenshot <span class="muted">(optional, helps the academy confirm faster)</span></label><input class="input" id="co-proof" name="proof" type="file" accept="image/*"></div>
          <p class="form-msg bad" data-err hidden></p>
          <button class="btn ${gw?.enabled ? "btn-ghost" : "btn-primary"} btn-lg btn-block" type="submit">${ic("check")}I've paid · Submit for confirmation</button>
        </form></section>` : ""}
      ${gw && !gw.enabled && !upi ? `<section class="step-card"><div class="step-head"><span class="step-num">${ic("phone")}</span><div><h2>Pay the academy</h2><p>Online payment is being set up. Call or WhatsApp to pay and get access today.</p></div></div><a class="btn btn-primary btn-lg" href="${waLink(`Namaste, I want to join: ${name} (${inr(item.price)}). My email: ${S.user.email}`)}" target="_blank" rel="noopener">${ic("chat")}WhatsApp ${esc(prettyPhone(ST().phone))}</a></section>` : ""}
    </div>
    <aside class="co-sum"><div class="sum-head"><span class="hi">${esc(kind === "plan" ? (item.hi || "सभी कोर्स") : (item.hi || ""))}</span><b>${esc(name)}</b><span style="color:var(--leaf-mute);font-weight:600">${months ? (months === 1 ? "1 month of access" : months + " months of access") : "Lifetime access"}</span></div>
      <div class="sum-body"><span class="eyebrow">Your order</span>
        ${kind === "plan" ? `<ul class="ticks">${(item.features || []).map(f => `<li>${ic("check")}<span>${esc(f)}</span></li>`).join("")}</ul>` : `<p class="muted">${item.lessons.length} video lessons with recipe cards.</p>`}
        <div class="sum-row sum-total"><span class="muted" style="font-weight:700">Total</span><b class="num">${inr(item.price)}</b></div>
        <div class="safe">${ic("shield")}<span>Logged in as ${esc(S.user.email)}. Access is added to this account.</span></div></div></aside></div>
  </main>`);
}
function paidView(p) {
  const ok = p.status === "paid" || p.status === "approved", col = ok ? "--hara" : "--genda";
  return `<div class="card success"><svg class="big-check" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="none" style="stroke:var(${col})" stroke-width="6"/><path d="M30 52 l13 13 l27 -29" fill="none" style="stroke:var(${col})" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <span class="chip dot ${ok ? "ok" : "wait"}">${ok ? "Payment successful" : "Waiting for the academy"}</span>
    <h1>${ok ? "You're in! Let's start cooking." : "Thank you! We got your payment details."}</h1>
    <p>${ok ? `${esc(p.itemName)} is open in your account.` : `The academy will match UTR <span class="mono">${esc(p.utr)}</span> with its UPI account and open ${esc(p.itemName)}. You'll get a notification.`}</p>
    <div class="hero-ctas" style="justify-content:center"><a class="btn btn-primary" href="#/dashboard">Go to my classes ${ic("arrow")}</a><a class="btn btn-ghost" href="#/payments">My payments</a></div></div>`;
}

/* ---------- handlers ---------- */
const setErr = (f, msg, cls = "bad") => { const el = f.querySelector("[data-err]"); if (!el) return; el.className = "form-msg " + cls; el.textContent = msg; el.hidden = !msg; };
const busy = (f, on) => f.querySelectorAll("button[type=submit]").forEach(b => b.classList.toggle("busy", on));
const val = (f, k) => (f.elements[k]?.value || "").trim();
const nextHash = f => f.dataset.next ? "#/" + f.dataset.next : "#/dashboard";

forms.enquiry = async f => {
  if (!val(f, "name")) return setErr(f, "Please enter your name.");
  if (digits(val(f, "phone")).length < 10) return setErr(f, "Enter a 10-digit mobile number so the academy can call you back.");
  busy(f, true);
  try { await sendEnquiry({ name: val(f, "name"), phone: val(f, "phone"), msg: val(f, "msg") }); f.reset(); setErr(f, ""); toast("Thank you! The academy will call you back soon."); }
  catch (e) { setErr(f, friendly(e)); } finally { busy(f, false); }
};
forms.login = async f => {
  if (!val(f, "email") || !f.elements.password.value) return setErr(f, "Enter your email and password.");
  busy(f, true);
  try { await login(val(f, "email"), f.elements.password.value); toast("Welcome back!"); go(nextHash(f)); }
  catch (e) { setErr(f, friendly(e)); busy(f, false); }
};
forms.register = async f => {
  const d = { name: val(f, "name"), phone: val(f, "phone"), email: val(f, "email"), city: val(f, "city"), password: f.elements.password.value };
  if (!d.name) return setErr(f, "Please enter your name.");
  if (digits(d.phone).length < 10) return setErr(f, "Enter your 10-digit mobile number.");
  if (!/^\S+@\S+\.\S+$/.test(d.email)) return setErr(f, "Enter a valid email address.");
  if (d.password.length < 6) return setErr(f, "Use at least 6 characters for the password.");
  busy(f, true);
  try { await register(d); toast("Account created. Welcome to the academy!"); confetti(90); go(nextHash(f)); }
  catch (e) { setErr(f, friendly(e)); busy(f, false); }
};
forms.forgot = async f => {
  if (!/^\S+@\S+\.\S+$/.test(val(f, "email"))) return setErr(f, "Enter the email you signed up with.");
  busy(f, true);
  try { await resetPassword(val(f, "email")); setErr(f, "Check your inbox for the reset link (also look in Spam).", "ok"); }
  catch (e) { setErr(f, friendly(e)); } finally { busy(f, false); }
};
forms.upi = async (f, ui, rerender) => {
  const utr = digits(val(f, "utr"));
  if (utr.length !== 12) return setErr(f, "The UPI reference number has 12 digits.");
  busy(f, true); setErr(f, "");
  try {
    const file = f.elements.proof?.files?.[0];
    const proof = file || null;
    const id = await submitUpiPayment({ kind: f.dataset.kind, itemId: f.dataset.id, utr, proof });
    const item = f.dataset.kind === "plan" ? S.plans.find(p => p.id === f.dataset.id) : S.courses.find(c => c.id === f.dataset.id);
    ui.paid = { id, status: "pending", utr, itemName: f.dataset.kind === "plan" ? `${item.name} plan` : item.title };
    rerender(); window.scrollTo({ top: 0, behavior: smooth() });
  } catch (e) { setErr(f, friendly(e)); busy(f, false); }
};

actions.logout = async () => { await logout(); toast("Logged out."); go("#/"); };
actions.menu = b => { const pop = b.parentElement.querySelector(".menu-pop"); pop.hidden = !pop.hidden; b.setAttribute("aria-expanded", String(!pop.hidden)); };
actions.peek = b => { const i = b.parentElement.querySelector("input"); i.type = i.type === "password" ? "text" : "password"; };
actions.google = async b => { try { await googleLogin(); toast("Welcome!"); go(b.dataset.next ? "#/" + b.dataset.next : "#/dashboard"); } catch (e) { toast(friendly(e), "bad"); } };
actions["free-lesson"] = () => {
  const c = S.courses.find(x => x.isFree || x.lessons.some(l => l.free));
  if (!c) return toast("Free lessons are coming soon.", "bad");
  go(`#/learn/${c.id}/${(c.lessons.find(l => l.free) || c.lessons[0]).id}`);
};
actions["pay-online"] = async (b, ui, rerender) => {
  b.classList.add("busy");
  try {
    const order = await createOrder(b.dataset.kind, b.dataset.id);
    const finish = async r => {
      try { const res = await verifyPayment(r); ui.paid = { status: "paid", itemName: res.itemName }; confetti(); rerender(); window.scrollTo({ top: 0 }); }
      catch (e) { toast("We received your payment but couldn't confirm it yet. It will appear in a minute.", "bad"); go("#/payments"); }
    };
    if (order.mock) { // local emulator only: pretend Razorpay succeeded
      const paymentId = "pay_mock" + Date.now();
      const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("mock_secret"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      const sig = [...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${order.orderId}|${paymentId}`)))].map(x => x.toString(16).padStart(2, "0")).join("");
      return finish({ orderId: order.orderId, paymentId, signature: sig });
    }
    await loadRazorpay();
    const rz = new window.Razorpay({
      key: order.keyId, amount: order.amount, currency: "INR", order_id: order.orderId,
      name: ST().name, description: b.dataset.kind === "plan" ? "Cooking classes plan" : "Cooking course", image: location.origin + "/icon.svg",
      prefill: { name: S.profile?.name || "", email: S.user.email || "", contact: S.profile?.phone || "" },
      theme: { color: "#D81B60" },
      handler: r => finish({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }),
      modal: { ondismiss: () => b.classList.remove("busy") }
    });
    rz.on("payment.failed", r => toast(r.error?.description || "Payment failed. Please try again.", "bad"));
    rz.open();
  } catch (e) { toast(friendly(e), "bad"); b.classList.remove("busy"); }
};
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = res; s.onerror = () => rej(new Error("Couldn't load the payment window. Check your internet.")); document.head.appendChild(s); });
}
export async function prepCheckout(rerender) { if (S.gateway === null) { await gatewayStatus(); rerender(); } }
