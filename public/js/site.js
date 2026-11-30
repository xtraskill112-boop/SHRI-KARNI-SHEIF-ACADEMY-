// Public website: header, footer, home, course page, sign-in pages, checkout, photo credits.
import { S, canOpenCourse, canOpenLesson, accessOf, courseProgress, register, login, googleLogin, resetPassword, logout, sendEnquiry, submitUpiPayment, gatewayStatus, createOrder, verifyPayment, friendly } from "./data.js";
import { esc, inr, fdate, digits, prettyPhone, hrs, totalMinutes, ic, avatar, cover, logoHTML, toast, qrSVG, smooth } from "./ui.js";

export const go = h => { if (location.hash !== h) location.hash = h; else window.dispatchEvent(new HashChangeEvent("hashchange")); };
export const actions = {}, forms = {};
const ST = () => S.settings;
const shortName = () => ST().name.replace(/\s*chef academy\s*$/i, "") || ST().name;
const waNumber = () => { const d = digits(ST().whatsapp || ST().phone).replace(/^0/, ""); return d.length === 10 ? "91" + d : d; };
const waLink = (text = "") => `https://wa.me/${waNumber()}${text ? "?text=" + encodeURIComponent(text) : ""}`;
export const unreadCount = () => { const seen = S.profile?.seenAt || 0; return [...S.notes.mine, ...S.notes.all].filter(n => n.createdAt > seen).length; };
export const activePlans = () => S.plans.filter(p => p.active !== false);
const sampleTag = c => c.sample ? `<span class="sample-tag" title="Sample content. The academy will replace it.">Sample</span>` : "";
const lessonCount = n => `${n} lesson${n === 1 ? "" : "s"}`;
export const emptyBox = (icon, title, text, cta = "") => `<div class="empty-state">${ic(icon)}<b>${title}</b>${text ? `<p>${text}</p>` : ""}${cta}</div>`;

// Photo credits for the bundled pictures (CC BY / CC BY-SA, from Wikimedia Commons)
let CREDITS = [];
fetch("/img/credits.json").then(r => r.ok ? r.json() : []).then(c => { CREDITS = c; document.dispatchEvent(new Event("skca:refresh")); }).catch(() => {});
const creditFor = file => CREDITS.find(c => c.file === file.replace(/^\//, ""));
const credit = file => { const c = creditFor(file); return c ? `Photo: ${esc(c.artist)}, <a href="${esc(c.source)}" target="_blank" rel="noopener">${esc(c.license)}</a>` : ""; };

/* ---------- header and footer ---------- */
const NAV = [["courses", "Courses"], ["fees", "Fees"], ["how", "How it works"], ["about", "About"], ["contact", "Contact"]];
export function header() {
  const s = ST(), u = S.user, unread = u ? unreadCount() : 0;
  const name = S.profile?.name || u?.displayName || "";
  return `<a class="skip" href="#main">Skip to content</a>
  ${s.announcement ? `<div class="announce"><div class="wrap">${esc(s.announcement)}</div></div>` : ""}
  <div class="utility"><div class="wrap"><span class="left">${esc(s.tagline)}</span>
    <span class="right"><a href="tel:${esc(digits(s.phone))}">${ic("phone")} ${esc(prettyPhone(s.phone))}</a><a href="${waLink()}" target="_blank" rel="noopener">${ic("chat")} WhatsApp</a><span class="timings">${esc(s.timings)}</span></span></div></div>
  <header class="site-head"><div class="wrap head-row">
    <a class="brand" href="#/" aria-label="${esc(s.name)}, home">${logoHTML(s.logo)}<span class="brand-name"><b>${esc(shortName())}</b><small>${shortName() !== s.name ? "Chef Academy" : ""}</small></span></a>
    <nav class="nav" aria-label="Main">${NAV.map(([id, l]) => `<a href="#/" data-then="${id}">${l}</a>`).join("")}</nav>
    <div class="head-cta">${u ? `
      <a class="icon-btn" href="#/notifications" aria-label="Notifications${unread ? `, ${unread} unread` : ""}">${ic("bell")}${unread ? `<i>${unread}</i>` : ""}</a>
      <div class="menu"><button class="btn btn-soft btn-sm" data-action="menu" aria-expanded="false" aria-haspopup="true">${ic("user")}<span>${esc(name.split(" ")[0] || "Account")}</span></button>
        <div class="menu-pop" hidden><div class="who"><b>${esc(name || "Student")}</b><small>${esc(u.email || "")}</small></div>
          ${S.isAdmin ? `<a href="#/admin">${ic("grid")}Admin panel</a>` : ""}
          <a href="#/dashboard">${ic("book")}My classes</a><a href="#/payments">${ic("rupee")}Payments</a><a href="#/profile">${ic("user")}Profile</a>
          <button data-action="logout">${ic("back")}Log out</button></div></div>
      <a class="btn btn-primary btn-sm hide-sm" href="#/dashboard">My classes</a>` : `
      <a class="link hide-sm" href="#/login">Log in</a><a class="btn btn-primary btn-sm" href="#/register">Enrol</a>`}
      <button class="menu-btn" data-action="mobile-nav" aria-expanded="false" aria-controls="mobile-nav" aria-label="Menu">${ic("menu")}</button>
    </div>
  </div>
  <nav class="mobile-nav" id="mobile-nav" aria-label="Main">${NAV.map(([id, l]) => `<a href="#/" data-then="${id}">${l}</a>`).join("")}${u ? `<a href="#/dashboard">My classes</a>` : `<a href="#/login">Log in</a>`}</nav>
  </header>`;
}
export function footer() {
  const s = ST(), so = s.socials || {};
  const social = [["Instagram", so.instagram], ["YouTube", so.youtube], ["Facebook", so.facebook]].filter(x => x[1]);
  return `<footer class="site-foot"><div class="wrap">
    <div class="foot-grid">
      <div class="foot-brand"><b>${esc(s.name)}</b><span class="hi">${esc(s.hi)}</span><p>${esc(s.tagline)}. Recorded classes with a recipe card for every lesson.</p></div>
      <div><h4>Courses</h4>${S.courses.slice(0, 6).map(c => `<a href="#/course/${esc(c.id)}">${esc(c.title)}</a>`).join("") || `<a href="#/" data-then="courses">All courses</a>`}</div>
      <div><h4>Academy</h4><a href="#/" data-then="fees">Fees</a><a href="#/" data-then="how">How it works</a><a href="#/" data-then="faq">Questions</a><a href="#/dashboard">Student login</a><a href="#/credits">Photo credits</a></div>
      <div><h4>Contact</h4><a href="tel:${esc(digits(s.phone))}">${esc(prettyPhone(s.phone))}</a><a href="${waLink()}" target="_blank" rel="noopener">WhatsApp</a>${s.email ? `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : ""}${social.map(([n, l]) => `<a href="${esc(l)}" target="_blank" rel="noopener">${n}</a>`).join("")}</div>
    </div>
    <div class="foot-bottom"><span>© ${new Date().getFullYear()} ${esc(s.name)}</span><span>${esc(s.timings)} · <a href="#/admin">Staff login</a></span></div>
  </div></footer>
  <a class="wa-float" href="${waLink(`Namaste, I would like to know about the cooking classes at ${s.name}.`)}" target="_blank" rel="noopener" aria-label="Chat with the academy on WhatsApp">${ic("chat")}</a>`;
}
export const page = body => header() + `<main id="main" tabindex="-1">${body}</main>` + footer();

/* ---------- home ---------- */
export function viewHome(ui) {
  const s = ST(), cs = S.courses;
  const plans = activePlans(), cheapest = [...plans].sort((a, b) => a.price / a.months - b.price / b.months)[0];
  const lowest = plans.length ? Math.min(...plans.map(p => p.months === 1 ? p.price : Infinity)) : 0;
  const levels = ["All", ...new Set(cs.map(c => c.level).filter(Boolean))];
  if (!levels.includes(ui.level)) ui.level = "All";
  const shown = cs.filter(c => ui.level === "All" || c.level === ui.level);
  const [lead, ...rest] = shown;
  const chef = s.chef || {};
  const freeCourse = cs.find(x => x.isFree || x.lessons.some(l => l.free));
  return page(`
  <section class="hero"><div class="wrap hero-grid">
    <div class="hero-copy">
      <span class="eyebrow">${esc(s.hi)}</span>
      <h1>${esc(s.headline)}</h1>
      <p class="hi-line">${esc(s.hiLine)}</p>
      <p class="lede">${esc(s.heroText)}</p>
      <div class="hero-ctas"><a class="btn btn-primary btn-lg" href="#/" data-then="courses">See the courses</a>${freeCourse ? `<button class="link" data-action="free-lesson">${ic("play")}Watch a free lesson</button>` : ""}</div>
      <dl class="facts">
        <div><dt>Courses</dt><dd class="num">${cs.length || "—"}</dd></div>
        <div><dt>Taught in</dt><dd>Hindi</dd></div>
        <div><dt>Fees from</dt><dd class="num">${isFinite(lowest) && lowest ? inr(lowest) + " a month" : cheapest ? inr(cheapest.price) : "—"}</dd></div>
      </dl>
    </div>
    <figure class="hero-photo"><img src="/img/hero.jpg" alt="A plate of dal baati churma with dal, churma and chutneys" width="1800" height="1492" fetchpriority="high"><figcaption>Dal baati churma. ${credit("/img/hero.jpg")}</figcaption></figure>
  </div></section>

  <section class="section sand" id="courses"><div class="wrap">
    <div class="sec-head"><div><span class="eyebrow">Courses</span><h2>Choose what you want to learn</h2><p>Every plan opens every course. Start with any of them and move between courses as you like.</p></div>
      ${levels.length > 2 ? `<div class="filters" role="group" aria-label="Filter courses by level">${levels.map(l => `<button data-level="${esc(l)}" aria-pressed="${ui.level === l}">${esc(l)}</button>`).join("")}</div>` : ""}</div>
    ${cs.some(c => c.sample) ? `<p class="notice wait" style="margin:-.5rem 0 1.5rem"><span>Courses marked <span class="sample-tag" style="margin:0">Sample</span> are placeholder content and will be replaced with the academy's own classes.</span></p>` : ""}
    ${lead ? featureCourse(lead) + (rest.length ? `<div class="course-list">${rest.map(courseItem).join("")}</div>` : "") : emptyBox("book", "Courses are being prepared", `The first classes will appear here soon. For details, call ${esc(prettyPhone(s.phone))}.`)}
  </div></section>

  <section class="section" id="how"><div class="wrap split">
    <figure><img src="/img/kitchen.jpg" alt="Jalebi being fried in a large kadhai" loading="lazy" width="1400" height="1050"><figcaption>${credit("/img/kitchen.jpg")}</figcaption></figure>
    <div><span class="eyebrow">How the classes work</span><h2 style="font-size:clamp(1.7rem,3vw,2.35rem);margin-top:.4rem">Learn at your own pace, cook in your own kitchen</h2>
      <ul class="points">
        <li>${ic("video")}<div><b>Recorded video lessons</b><p>Each dish is shown from start to finish in Hindi. Pause and replay as often as you need while your plan is active.</p></div></li>
        <li>${ic("note")}<div><b>A recipe card under every lesson</b><p>Quantities and the method are written out, so you can cook without rewinding the video.</p></div></li>
        <li>${ic("check")}<div><b>Track what you have finished</b><p>Mark lessons as complete and pick up where you left off from your dashboard.</p></div></li>
        <li>${ic("award")}<div><b>Certificate on completion</b><p>Finish every lesson of a course to download a certificate in your name.</p></div></li>
      </ul></div>
  </div></section>

  ${plans.length ? `<section class="section sand" id="fees"><div class="wrap">
    <div class="sec-head"><div><span class="eyebrow">Fees</span><h2>Simple fees, every course included</h2><p>Choose how long you want access. If you renew before your plan ends, the new time is added on top.</p></div></div>
    <div class="fees ${plans.length === 1 ? "single" : ""}">${plans.map(feeColumn).join("")}</div>
    <p class="fee-note">Payment is made directly to the academy. Your classes open as soon as the payment is confirmed.</p>
  </div></section>` : `<span id="fees"></span>`}

  <section class="section" id="enrol"><div class="wrap">
    <div class="sec-head"><div><span class="eyebrow">Enrolment</span><h2>Getting started</h2></div></div>
    <ol class="steps">
      <li><b>Create an account</b><p>Your name, mobile number and email. It takes about a minute.</p></li>
      <li><b>Choose a plan</b><p>Pick the monthly plan or a longer one from the fees above.</p></li>
      <li><b>Pay the academy</b><p>Scan the UPI QR code at checkout, or pay online where that option is shown.</p></li>
      <li><b>Start learning</b><p>Every course opens in your account once the payment is confirmed.</p></li>
    </ol>
  </div></section>

  <section class="section sand" id="about"><div class="wrap about">
    <div class="text"><span class="eyebrow">About the academy</span><h2 style="font-size:clamp(1.7rem,3vw,2.35rem)">${esc(s.name)}</h2><p>${esc(s.about)}</p>
      ${chef.name ? `<div class="chef-card">${chef.photo ? `<img src="${esc(chef.photo)}" alt="${esc(chef.name)}" loading="lazy">` : ""}<div><b>${esc(chef.name)}</b><small>${esc([chef.title, chef.years ? `${chef.years} years of experience` : ""].filter(Boolean).join(" · "))}</small>${chef.bio ? `<p>${esc(chef.bio)}</p>` : ""}</div></div>` : ""}</div>
    ${s.gallery?.length ? `<div class="gallery" style="margin-top:0;grid-template-columns:1fr 1fr">${s.gallery.slice(0, 4).map(g => `<img src="${esc(g)}" alt="At the academy" loading="lazy">`).join("")}</div>`
      : `<figure style="margin:0"><img src="/img/kachori.jpg" alt="Kachori being fried in hot oil" loading="lazy" style="width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:var(--radius)" width="900" height="1200"><figcaption>${credit("/img/kachori.jpg")}</figcaption></figure>`}
  </div></section>

  ${S.reviews.length ? `<section class="section"><div class="wrap"><div class="sec-head"><div><span class="eyebrow">Students</span><h2>What students say</h2></div></div>
    <div class="reviews">${S.reviews.slice(0, 6).map(r => `<figure class="review" style="margin:0">${r.rating ? `<span class="stars" aria-label="${r.rating} out of 5">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span>` : ""}<blockquote>${esc(r.text)}</blockquote><figcaption class="by">${r.photo ? `<img src="${esc(r.photo)}" alt="">` : avatar(r.name || "?")}<span>${esc(r.name)}<small>${esc(r.city || "")}</small></span></figcaption></figure>`).join("")}</div></div></section>` : ""}

  <section class="section" id="faq"><div class="wrap faq-grid">
    <div class="side-note"><span class="eyebrow">Questions</span><h2 style="font-size:clamp(1.7rem,3vw,2.35rem)">Before you join</h2><p>Can't find your answer? Call or message the academy.</p><a class="btn btn-ghost" href="${waLink()}" target="_blank" rel="noopener">${ic("chat")}Message on WhatsApp</a></div>
    <div class="faq">${(s.faqs || []).map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("")}</div>
  </div></section>

  <section class="section sand" id="contact"><div class="wrap contact">
    <div class="contact-info"><span class="eyebrow">Contact</span><h2 style="font-size:clamp(1.7rem,3vw,2.35rem)">Talk to the academy</h2>
      <dl>
        <div><dt>Phone and WhatsApp</dt><dd><a href="tel:${esc(digits(s.phone))}">${esc(prettyPhone(s.phone))}</a></dd></div>
        <div><dt>Hours</dt><dd>${esc(s.timings)}</dd></div>
        ${s.address ? `<div><dt>Address</dt><dd>${esc(s.address)}${s.mapLink ? `<br><a class="link" href="${esc(s.mapLink)}" target="_blank" rel="noopener">${ic("pin")}Open in Google Maps</a>` : ""}</dd></div>` : ""}
        ${s.email ? `<div><dt>Email</dt><dd><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></dd></div>` : ""}
      </dl></div>
    <form class="card form" data-form="enquiry" novalidate aria-labelledby="enq-title">
      <div><h3 id="enq-title" style="font-size:1.4rem">Send an enquiry</h3><p class="muted" style="margin-top:.2rem">Leave your number and the academy will call you back.</p></div>
      <div class="form-row"><div class="field"><label for="eq-name">Name</label><input class="input" id="eq-name" name="name" autocomplete="name" required maxlength="80"></div>
        <div class="field"><label for="eq-phone">Mobile number</label><input class="input" id="eq-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" required></div></div>
      <div class="field"><label for="eq-msg">Message <span class="muted">(optional)</span></label><textarea class="textarea" id="eq-msg" name="msg" maxlength="1000" placeholder="For example, which course you are interested in"></textarea></div>
      <p class="form-msg bad" data-err role="alert" hidden></p>
      <div><button class="btn btn-primary" type="submit">Send enquiry</button></div>
    </form>
  </div></section>`);
}
function featureCourse(c) {
  return `<article class="feature-course">
    <a class="photo" href="#/course/${esc(c.id)}" tabindex="-1" aria-hidden="true">${cover(c)}</a>
    <div class="info"><span class="hi">${esc(c.hi || "")}</span><h3><a href="#/course/${esc(c.id)}">${esc(c.title)}</a>${sampleTag(c)}</h3><p>${esc(c.blurb || "")}</p>
      <ul class="syllabus">${c.lessons.slice(0, 4).map(l => `<li><span>${esc(l.t)}${l.free ? `<span class="free">Free</span>` : ""}</span><span>${l.dur || 0} min</span></li>`).join("")}</ul>
      <div class="meta"><span>${ic("video")}${lessonCount(c.lessons.length)}</span><span>${ic("clock")}${hrs(totalMinutes(c))}</span><span>${esc(c.level || "All levels")}</span></div>
      <a class="btn btn-ghost" href="#/course/${esc(c.id)}">View the full course</a></div>
  </article>`;
}
function courseItem(c) {
  const prog = S.user ? courseProgress(c) : null;
  return `<article class="course-item"><span class="photo">${cover(c)}</span>
    <div><h3><a href="#/course/${esc(c.id)}">${esc(c.title)}</a>${sampleTag(c)}</h3><span class="hi">${esc(c.hi || "")}</span><p>${esc(c.blurb || "")}</p>
      <div class="meta"><span>${lessonCount(c.lessons.length)}</span><span>${hrs(totalMinutes(c))}</span><span>${esc(c.level || "All levels")}</span>${c.isFree ? `<span>Free course</span>` : c.price > 0 ? `<span>${inr(c.price)} on its own</span>` : ""}${prog?.n ? `<span>${prog.pct}% done</span>` : ""}</div></div>
  </article>`;
}
function feeColumn(p) {
  return `<div class="fee ${p.tag ? "featured" : ""}">
    <div class="top"><h3>${esc(p.name)}<span class="hi">${esc(p.hi || "")}</span></h3>${p.tag ? `<span class="badge">${esc(p.tag)}</span>` : ""}</div>
    <div class="price"><b class="num">${inr(p.price)}</b><span>${p.months === 1 ? "per month" : `for ${p.months} months`}</span></div>
    <ul class="ticks">${(p.features || []).map(f => `<li>${ic("check")}<span>${esc(f)}</span></li>`).join("")}</ul>
    <a class="btn ${p.tag ? "btn-primary" : "btn-ghost"} btn-block" href="#/checkout/plan/${esc(p.id)}">Choose ${esc(p.name.toLowerCase())}</a>
  </div>`;
}

/* ---------- course page ---------- */
export function viewCourse(id) {
  const c = S.courses.find(x => x.id === id);
  if (!c) return page(`<div class="wrap" style="padding-block:3rem">${emptyBox("book", "Course not found", "It may have been renamed or removed.", `<a class="btn btn-primary" href="#/" data-then="courses">See all courses</a>`)}</div>`);
  const open = canOpenCourse(c), a = accessOf(S.access);
  const freeLesson = c.lessons.find(l => l.free);
  const plans = activePlans();
  const prog = S.user ? courseProgress(c) : null;
  const until = c.isFree ? 0 : a.courses[c.id] || a.allUntil;
  const done = S.progress?.done?.[c.id] || {};
  return page(`<div class="wrap">
    <nav class="crumb" aria-label="Breadcrumb"><a href="#/" data-then="courses">Courses</a><span aria-hidden="true">/</span><span>${esc(c.title)}</span></nav>
    ${c.sample ? `<div class="notice wait"><p>${ic("info")}This is sample course content. The academy will replace it with its own classes.</p></div>` : ""}
    <div class="course-head">
      <div class="info"><span class="hi">${esc(c.hi || "")}</span><h1>${esc(c.title)}</h1><p class="lede">${esc(c.blurb || "")}</p>
        <div class="pills num"><span>${ic("video")}${lessonCount(c.lessons.length)}</span><span>${ic("clock")}${hrs(totalMinutes(c))}</span><span>${ic("lang")}Hindi</span><span>${ic("award")}${esc(c.level || "All levels")}</span></div>
        <div class="hero-ctas">${open
          ? `<a class="btn btn-primary btn-lg" href="#/learn/${esc(c.id)}">${prog?.n ? "Continue learning" : "Start the course"}</a>${until && until < 4e12 ? `<span class="access-pill">${ic("check")}Open until ${fdate(until)}</span>` : `<span class="access-pill">${ic("check")}${c.isFree ? "Free course" : "Unlocked"}</span>`}`
          : `${plans[0] ? `<a class="btn btn-primary btn-lg" href="#/checkout/plan/${esc((plans.find(p => p.tag) || plans[0]).id)}">Enrol to unlock</a>` : ""}${freeLesson ? `<a class="link" href="#/learn/${esc(c.id)}/${esc(freeLesson.id)}">${ic("play")}Watch the free lesson</a>` : ""}`}</div>
        ${prog?.n ? `<div style="width:min(100%,380px)"><small class="muted num">${prog.n} of ${prog.total} lessons complete</small><span class="progress"><i style="width:${prog.pct}%"></i></span></div>` : ""}
      </div>
      <span class="photo">${cover(c)}</span>
    </div>
    <div class="two-col">
      <section aria-labelledby="syl"><div class="card-h"><h2 id="syl">Lessons</h2>${c.lessons.some(l => l.free) && !open ? `<span class="chip ok">${c.lessons.filter(l => l.free).length} free to watch</span>` : ""}</div>
        <ol class="lessons">${c.lessons.map((l, i) => { const ok = canOpenLesson(c, l); return `<li class="lesson"><span class="idx num ${done[l.id] ? "done" : ""}" aria-label="${done[l.id] ? "Completed" : `Lesson ${i + 1}`}">${done[l.id] ? ic("check") : i + 1}</span><span><span class="t">${esc(l.t)}</span><span class="d num">${l.dur || 0} min${l.free && !open ? ` · <span style="color:var(--ok);font-weight:600">Free</span>` : ""}</span></span>${ok ? `<a class="btn btn-ghost btn-sm" href="#/learn/${esc(c.id)}/${esc(l.id)}">${l.free && !open ? "Preview" : "Watch"}</a>` : `<span class="lock">${ic("lock")}<span class="sr">Enrol to watch</span></span>`}</li>`; }).join("") || `<li class="muted" style="padding:1rem 0">Lessons are being added.</li>`}</ol>
        ${c.about ? `<div style="margin-top:2rem"><h2 style="font-size:1.35rem;margin-bottom:.5rem">About this course</h2><p style="color:var(--ink-2);white-space:pre-line">${esc(c.about)}</p></div>` : ""}
      </section>
      <aside>${!open && !c.isFree ? `<div class="buy-box"><h3>Ways to enrol</h3>
          ${plans.map(p => `<div class="row"><div><b>${esc(p.name)} plan</b><small>All courses for ${p.months === 1 ? "one month" : p.months + " months"}</small></div><a class="btn ${p.tag ? "btn-primary" : "btn-ghost"} btn-sm" href="#/checkout/plan/${esc(p.id)}">${inr(p.price)}</a></div>`).join("")}
          ${c.price > 0 ? `<div class="row"><div><b>This course only</b><small>${c.accessMonths ? c.accessMonths + " months of access" : "Lifetime access"}</small></div><a class="btn btn-ghost btn-sm" href="#/checkout/course/${esc(c.id)}">${inr(c.price)}</a></div>` : ""}
          <p class="hint">Questions? Call ${esc(prettyPhone(ST().phone))}.</p></div>`
        : `<div class="card"><h3 style="font-size:1.2rem">Recipe cards</h3><p class="muted" style="margin-top:.4rem">Every lesson has the ingredients and method written out below the video.</p></div>`}</aside>
    </div>
  </div>`);
}

/* ---------- sign-in pages ---------- */
const authShell = inner => page(`<div class="auth"><figure class="auth-photo"><img src="/img/paneer.jpg" alt="" loading="lazy"><figcaption>${credit("/img/paneer.jpg")}</figcaption></figure><div class="auth-form">${inner}</div></div>`);
const pwField = (id, label, auto) => `<div class="field"><label for="${id}">${label}</label><div class="pw-wrap"><input class="input" id="${id}" name="password" type="password" autocomplete="${auto}" required minlength="6"><button type="button" data-action="peek" aria-label="Show password" aria-controls="${id}">${ic("eye")}</button></div></div>`;
const googleBtn = next => `<div class="divider">or</div><button type="button" class="btn btn-google btn-block" data-action="google" data-next="${esc(next || "")}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 01-2.2 3.3v2.7h3.6c2-1.9 3.2-4.7 3.2-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0012 23z"/><path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 010-4.2V7.1H2.1a11 11 0 000 9.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.2 1.6l3.1-3.1A11 11 0 002.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>Continue with Google</button>`;
export function viewLogin(next) {
  if (S.user) { go(next ? "#/" + next : "#/dashboard"); return ""; }
  return authShell(`<form class="auth-card" data-form="login" data-next="${esc(next || "")}" novalidate>
    <h1>Log in</h1><p class="sub">Continue with your classes.</p>
    <div class="field"><label for="li-email">Email</label><input class="input" id="li-email" name="email" type="email" autocomplete="email" required></div>
    ${pwField("li-pass", "Password", "current-password")}
    <p class="form-msg bad" data-err role="alert" hidden></p>
    <button class="btn btn-primary btn-lg btn-block" type="submit">Log in</button>
    ${googleBtn(next)}
    <div class="small-links"><a href="#/forgot">Forgot your password?</a><a href="#/register${next ? "?next=" + encodeURIComponent(next) : ""}">Create an account</a></div>
  </form>`);
}
export function viewRegister(next) {
  if (S.user) { go(next ? "#/" + next : "#/dashboard"); return ""; }
  return authShell(`<form class="auth-card" data-form="register" data-next="${esc(next || "")}" novalidate>
    <h1>Create your account</h1><p class="sub">Signing up is free. You can watch the free lessons straight away.</p>
    <div class="field"><label for="rg-name">Full name</label><input class="input" id="rg-name" name="name" autocomplete="name" required maxlength="80"><span class="hint">This name is printed on your certificates.</span></div>
    <div class="form-row"><div class="field"><label for="rg-phone">Mobile number</label><input class="input" id="rg-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" required></div>
      <div class="field"><label for="rg-city">City <span class="muted">(optional)</span></label><input class="input" id="rg-city" name="city" autocomplete="address-level2" maxlength="60"></div></div>
    <div class="field"><label for="rg-email">Email</label><input class="input" id="rg-email" name="email" type="email" autocomplete="email" required><span class="hint">You log in with this email, and password reset links are sent here.</span></div>
    ${pwField("rg-pass", "Password", "new-password")}
    <p class="form-msg bad" data-err role="alert" hidden></p>
    <button class="btn btn-primary btn-lg btn-block" type="submit">Create account</button>
    <div class="small-links"><span class="muted">Already registered?</span><a href="#/login${next ? "?next=" + encodeURIComponent(next) : ""}">Log in</a></div>
  </form>`);
}
export function viewForgot() {
  return authShell(`<form class="auth-card" data-form="forgot" novalidate>
    <h1>Reset your password</h1><p class="sub">Enter the email you signed up with and we will send you a link to choose a new password.</p>
    <div class="field"><label for="fg-email">Email</label><input class="input" id="fg-email" name="email" type="email" autocomplete="email" required></div>
    <p class="form-msg" data-err role="alert" hidden></p>
    <button class="btn btn-primary btn-lg btn-block" type="submit">Send reset link</button>
    <div class="small-links"><a href="#/login">Back to log in</a></div>
  </form>`);
}

/* ---------- photo credits ---------- */
export function viewCredits() {
  return page(`<div class="wrap" style="padding-block:2.5rem 4rem"><div class="page-head" style="padding-top:0"><span class="eyebrow">Photo credits</span><h1>Photographs on this website</h1><p>The food photographs are by Wikimedia Commons contributors and are used under the licences shown. Photos uploaded by the academy are its own.</p></div>
    <ul class="credits">${CREDITS.map(c => `<li><img src="/${esc(c.file)}" alt="" loading="lazy"><div><b>${esc(c.title.replace(/\.\w+$/, ""))}</b><br><small>by ${esc(c.artist)} · <a href="${esc(c.source)}" target="_blank" rel="noopener">${esc(c.license)}</a> · resized for the web</small></div></li>`).join("") || `<li class="muted">Loading…</li>`}</ul></div>`);
}

/* ---------- checkout ---------- */
const UPI_NOTE = "REGISTATION"; // spelling as given by the academy
// upi:// for the QR code (read by UPI apps); upi.pe for the button (opens the app on a phone, shows a QR on a computer)
const upiLink = amount => `upi://pay?${new URLSearchParams({ pa: ST().upi, cu: "INR", pn: ST().payee || ST().name, am: Number(amount).toFixed(2), tn: UPI_NOTE })}`;
const upiPayLink = amount => `https://upi.pe/${encodeURIComponent(ST().upi).replace("%40", "@")}/${Number(amount).toFixed(2)}?${new URLSearchParams({ pn: ST().payee || ST().name, tn: UPI_NOTE })}`;
const period = m => m ? (m === 1 ? "one month" : `${m} months`) : "lifetime";
export function viewCheckout(kind, id, ui) {
  const next = `checkout/${kind}/${id}`;
  if (!S.user) { go(`#/login?next=${encodeURIComponent(next)}`); return ""; }
  const item = kind === "plan" ? S.plans.find(p => p.id === id && p.active !== false) : S.courses.find(c => c.id === id && c.price > 0);
  if (!item) return page(`<div class="wrap" style="padding-block:3rem">${emptyBox("tag", "This option is no longer available", "The fees may have changed. Please choose again.", `<a class="btn btn-primary" href="#/" data-then="fees">See fees</a>`)}</div>`);
  if (ui.paid) return page(`<div class="wrap">${paidView(ui.paid)}</div>`);
  const name = kind === "plan" ? `${item.name} plan` : item.title;
  const months = kind === "plan" ? item.months : Number(item.accessMonths || 0);
  const a = accessOf(S.access);
  const current = kind === "plan" ? a.allUntil : a.courses[item.id] || a.allUntil;
  const gw = S.gateway, upi = !!ST().upi;
  const pendingSame = S.myPayments.find(p => p.status === "pending" && p.itemId === item.id);
  return page(`<div class="wrap">
    <div class="page-head"><span class="eyebrow">Checkout</span><h1>${esc(name)}</h1><p>${kind === "plan" ? `Access to every course for ${period(months)}.` : `${esc(item.title)}, ${period(months)} access.`}</p></div>
    ${current ? `<div class="notice info" style="margin:0 0 1rem"><p>${ic("info")}Your access currently runs until ${fdate(current)}. Paying again adds ${period(months)} on top.</p></div>` : ""}
    ${pendingSame ? `<div class="notice wait" style="margin:0 0 1rem"><p>${ic("clock")}You already sent a UPI payment of ${inr(pendingSame.amount)} (reference ${esc(pendingSame.utr)}). It is waiting for the academy to confirm it.</p></div>` : ""}
    <div class="co-grid"><div class="steps-col">
      ${gw === null ? `<section class="step-card"><div class="boot" style="min-height:110px"><div class="spinner"></div>Checking payment options</div></section>` : ""}
      ${gw?.enabled ? `<section class="step-card" aria-labelledby="pay-online-h"><div class="step-head"><span class="step-num">${ic("shield")}</span><div><h2 id="pay-online-h">Pay online</h2><p>UPI, debit or credit card, or netbanking. Your classes open as soon as the payment goes through.</p></div></div>
        <button class="btn btn-primary btn-lg btn-block" data-action="pay-online" data-kind="${kind}" data-id="${esc(item.id)}">Pay ${inr(item.price)}</button>
        <p class="hint">Payments are processed by Razorpay. Card details are never shared with the academy.</p></section>` : ""}
      ${upi ? `<section class="step-card" aria-labelledby="pay-upi-h"><div class="step-head"><span class="step-num">${ic("qr")}</span><div><h2 id="pay-upi-h">${gw?.enabled ? "Or pay by UPI QR code" : "Pay by UPI"}</h2><p>Pay the academy directly, then enter the reference number from your UPI app. The academy confirms the payment and opens your classes.</p></div></div>
        <div class="upi-box"><div class="qr-frame" role="img" aria-label="UPI QR code for ${inr(item.price)}">${qrSVG(upiLink(item.price))}</div>
          <div style="display:grid;gap:.55rem;min-width:0"><span class="muted">Amount to pay</span><span class="upi-amt num">${inr(item.price)}</span><span>to <b>${esc(ST().payee || ST().name)}</b></span>
            <div class="upi-id"><span class="mono">${esc(ST().upi)}</span><button type="button" class="copy-light" data-copy="${esc(ST().upi)}" data-label="UPI ID">${ic("copy")}Copy</button></div>
            <span class="apps">Works with PhonePe, Google Pay, Paytm, BHIM and bank apps.</span>
            <a href="${esc(upiPayLink(item.price))}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm" style="justify-self:start">Pay ${inr(item.price)} with a UPI app</a></div></div>
        <form class="form" data-form="upi" data-kind="${kind}" data-id="${esc(item.id)}" novalidate>
          <div class="field"><label for="co-utr">UPI reference number (UTR)</label><input class="input mono" id="co-utr" name="utr" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="12 digits" required aria-describedby="utr-hint"><span class="hint" id="utr-hint">In your UPI app, open the payment. The 12-digit number is labelled UTR or UPI Ref No.</span></div>
          <div class="field"><label for="co-proof">Payment screenshot <span class="muted">(optional)</span></label><input class="input" id="co-proof" name="proof" type="file" accept="image/*"></div>
          <p class="form-msg bad" data-err role="alert" hidden></p>
          <button class="btn ${gw?.enabled ? "btn-ghost" : "btn-primary"} btn-lg btn-block" type="submit">Submit payment details</button>
        </form></section>` : ""}
      ${gw && !gw.enabled && !upi ? `<section class="step-card"><div class="step-head"><span class="step-num">${ic("phone")}</span><div><h2>Pay the academy</h2><p>Online payment is not set up yet. Call or message the academy to pay and have your classes opened today.</p></div></div><a class="btn btn-primary btn-lg" href="${waLink(`Namaste, I would like to join: ${name} (${inr(item.price)}). My account email is ${S.user.email}.`)}" target="_blank" rel="noopener">${ic("chat")}Message ${esc(prettyPhone(ST().phone))}</a></section>` : ""}
    </div>
    <aside class="co-sum" aria-label="Order summary"><div class="sum-head"><span class="hi">${esc(item.hi || "")}</span><b>${esc(name)}</b><span>${months ? `${period(months)} of access` : "Lifetime access"}</span></div>
      <div class="sum-body">
        ${kind === "plan" ? `<ul class="ticks">${(item.features || []).map(f => `<li>${ic("check")}<span>${esc(f)}</span></li>`).join("")}</ul>` : `<p class="muted">${lessonCount(item.lessons.length)} with recipe cards.</p>`}
        <div class="sum-row sum-total"><span class="muted">Total</span><b class="num">${inr(item.price)}</b></div>
        <p class="safe">${ic("user")}<span>Access is added to ${esc(S.user.email)}.</span></p></div></aside></div>
  </div>`);
}
function paidView(p) {
  const ok = p.status === "paid" || p.status === "approved";
  return `<div class="success" role="status"><span class="mark ${ok ? "" : "wait"}">${ic(ok ? "check" : "clock")}</span>
    <h1>${ok ? "Payment received" : "Payment details sent"}</h1>
    <p>${ok ? `${esc(p.itemName)} is now open in your account.` : `The academy will check reference <span class="mono">${esc(p.utr)}</span> against its UPI account and then open ${esc(p.itemName)}. You will see a notification in your account when this is done.`}</p>
    <div class="hero-ctas" style="justify-content:center"><a class="btn btn-primary" href="#/dashboard">Go to my classes</a><a class="btn btn-ghost" href="#/payments">View payments</a></div></div>`;
}

/* ---------- form and button handlers ---------- */
const setErr = (f, msg, cls = "bad") => { const el = f.querySelector("[data-err]"); if (!el) return; el.className = "form-msg " + cls; el.textContent = msg; el.hidden = !msg; };
const busy = (f, on) => f.querySelectorAll("button[type=submit]").forEach(b => b.classList.toggle("busy", on));
const val = (f, k) => (f.elements[k]?.value || "").trim();
const nextHash = f => f.dataset.next ? "#/" + f.dataset.next : "#/dashboard";
const invalid = (f, name, msg) => { const el = f.elements[name]; if (el) { el.setAttribute("aria-invalid", "true"); el.focus(); } setErr(f, msg); };
const clearInvalid = f => f.querySelectorAll("[aria-invalid]").forEach(el => el.removeAttribute("aria-invalid"));
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

forms.enquiry = async f => {
  clearInvalid(f);
  if (!val(f, "name")) return invalid(f, "name", "Please enter your name.");
  if (digits(val(f, "phone")).length < 10) return invalid(f, "phone", "Please enter a 10-digit mobile number so the academy can call you back.");
  busy(f, true);
  try { await sendEnquiry({ name: val(f, "name"), phone: val(f, "phone"), msg: val(f, "msg") }); f.reset(); setErr(f, "Thank you. The academy will call you back.", "ok"); }
  catch (e) { setErr(f, friendly(e)); } finally { busy(f, false); }
};
forms.login = async f => {
  clearInvalid(f);
  if (!EMAIL.test(val(f, "email"))) return invalid(f, "email", "Please enter the email you signed up with.");
  if (!f.elements.password.value) return invalid(f, "password", "Please enter your password.");
  busy(f, true);
  try { await login(val(f, "email"), f.elements.password.value); go(nextHash(f)); }
  catch (e) { setErr(f, friendly(e)); busy(f, false); }
};
forms.register = async f => {
  clearInvalid(f);
  const d = { name: val(f, "name"), phone: val(f, "phone"), email: val(f, "email"), city: val(f, "city"), password: f.elements.password.value };
  if (!d.name) return invalid(f, "name", "Please enter your full name.");
  if (digits(d.phone).length < 10) return invalid(f, "phone", "Please enter your 10-digit mobile number.");
  if (!EMAIL.test(d.email)) return invalid(f, "email", "Please enter a valid email address.");
  if (d.password.length < 6) return invalid(f, "password", "Please use at least 6 characters for the password.");
  busy(f, true);
  try { await register(d); toast("Your account is ready."); go(nextHash(f)); }
  catch (e) { setErr(f, friendly(e)); busy(f, false); }
};
forms.forgot = async f => {
  clearInvalid(f);
  if (!EMAIL.test(val(f, "email"))) return invalid(f, "email", "Please enter the email you signed up with.");
  busy(f, true);
  try { await resetPassword(val(f, "email")); setErr(f, "If an account exists for this email, a reset link is on its way. Check your spam folder too.", "ok"); }
  catch (e) { setErr(f, friendly(e)); } finally { busy(f, false); }
};
forms.upi = async (f, ui, rerender) => {
  clearInvalid(f);
  const utr = digits(val(f, "utr"));
  if (utr.length !== 12) return invalid(f, "utr", "The UPI reference number has 12 digits.");
  busy(f, true); setErr(f, "");
  try {
    const proof = f.elements.proof?.files?.[0] || null;
    const id = await submitUpiPayment({ kind: f.dataset.kind, itemId: f.dataset.id, utr, proof });
    const item = f.dataset.kind === "plan" ? S.plans.find(p => p.id === f.dataset.id) : S.courses.find(c => c.id === f.dataset.id);
    ui.paid = { id, status: "pending", utr, itemName: f.dataset.kind === "plan" ? `the ${item.name.toLowerCase()} plan` : item.title };
    rerender(); window.scrollTo({ top: 0, behavior: smooth() });
  } catch (e) { setErr(f, friendly(e)); busy(f, false); }
};

actions.logout = async () => { await logout(); toast("You have logged out."); go("#/"); };
actions.menu = b => { const pop = b.parentElement.querySelector(".menu-pop"); pop.hidden = !pop.hidden; b.setAttribute("aria-expanded", String(!pop.hidden)); };
actions["mobile-nav"] = b => { const nav = document.getElementById("mobile-nav"); const open = !nav.classList.contains("open"); nav.classList.toggle("open", open); b.setAttribute("aria-expanded", String(open)); };
actions.peek = b => { const i = b.parentElement.querySelector("input"); const show = i.type === "password"; i.type = show ? "text" : "password"; b.setAttribute("aria-label", show ? "Hide password" : "Show password"); };
actions.google = async b => { try { await googleLogin(); go(b.dataset.next ? "#/" + b.dataset.next : "#/dashboard"); } catch (e) { toast(friendly(e), "bad"); } };
actions["free-lesson"] = () => {
  const c = S.courses.find(x => x.isFree || x.lessons.some(l => l.free));
  if (!c) return toast("Free lessons will be added soon.", "bad");
  go(`#/learn/${c.id}/${(c.lessons.find(l => l.free) || c.lessons[0]).id}`);
};
actions["pay-online"] = async (b, ui, rerender) => {
  b.classList.add("busy");
  try {
    const order = await createOrder(b.dataset.kind, b.dataset.id);
    const finish = async r => {
      try { const res = await verifyPayment(r); ui.paid = { status: "paid", itemName: res.itemName }; rerender(); window.scrollTo({ top: 0 }); }
      catch (e) { toast("Your payment was received but is still being confirmed. It will appear under Payments shortly.", "bad"); go("#/payments"); }
    };
    if (order.mock) { // local emulator only: simulates a successful Razorpay payment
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
      theme: { color: "#1F3A5F" },
      handler: r => finish({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }),
      modal: { ondismiss: () => b.classList.remove("busy") }
    });
    rz.on("payment.failed", r => toast(r.error?.description || "The payment did not go through. Please try again.", "bad"));
    rz.open();
  } catch (e) { toast(friendly(e), "bad"); b.classList.remove("busy"); }
};
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = res; s.onerror = () => rej(new Error("The payment window could not load. Please check your internet connection.")); document.head.appendChild(s); });
}
export async function prepCheckout(rerender) { if (S.gateway === null) { await gatewayStatus(); rerender(); } }
