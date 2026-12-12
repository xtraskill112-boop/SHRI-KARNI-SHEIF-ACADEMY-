// Public website: header, footer, home, course page, sign-in pages, checkout.
import { S, canOpenCourse, canOpenLesson, accessOf, courseProgress, needsEmailOtp, sendEmailOtp, verifyEmailOtp, register, login, googleLogin, resetPassword, logout, sendEnquiry, submitUpiPayment, callbackEnabled, requestCallback, fingerprintAvailable, fingerprintLogin, fingerprintEmail, gatewayStatus, createOrder, verifyPayment, friendly } from "./data.js";
import { esc, inr, fdate, digits, prettyPhone, hrs, totalMinutes, ic, avatar, cover, dishSVG, courseTheme, CATEGORIES, logoHTML, toast, qrSVG, smooth, safeUrl } from "./ui.js";

export const go = h => { if (location.hash !== h) location.hash = h; else window.dispatchEvent(new HashChangeEvent("hashchange")); };
export const actions = {}, forms = {};
const ST = () => S.settings;
const shortName = () => ST().name.replace(/\s*chef academy\s*$/i, "") || ST().name;
const waNumber = () => { const d = digits(ST().whatsapp || ST().phone).replace(/^0/, ""); return d.length === 10 ? "91" + d : d; };
const waLink = (text = "") => `https://wa.me/${waNumber()}${text ? "?text=" + encodeURIComponent(text) : ""}`;
export const unreadCount = () => { const seen = S.profile?.seenAt || 0; return [...S.notes.mine, ...S.notes.all].filter(n => n.createdAt > seen).length; };
export const activePlans = () => S.plans.filter(p => p.active !== false);
const featuredPlan = () => { const p = activePlans(); return p.find(x => x.tag) || p[0]; };
const monthlyPlan = () => activePlans().filter(p => p.months === 1).sort((a, b) => a.price - b.price)[0];
const sampleTag = c => c.sample ? `<span class="sample-tag" title="Sample content. The academy will replace it.">Sample</span>` : "";
const lessonCount = n => `${n} lesson${n === 1 ? "" : "s"}`;
const freeLessonOf = c => c.lessons.find(l => l.free);
export const emptyBox = (icon, title, text, cta = "") => `<div class="empty-state">${ic(icon)}<b>${title}</b>${text ? `<p>${text}</p>` : ""}${cta}</div>`;
const sec = (id, eyebrow, title, text = "", extra = "", cls = "") => `<div class="sec-head ${cls}"><div>${eyebrow ? `<span class="eyebrow">${eyebrow}</span>` : ""}<h2 id="${id}-h">${title}</h2>${text ? `<p>${text}</p>` : ""}</div>${extra}</div>`;

/* ---------- header and footer ---------- */
const NAV = [["courses", "Courses"], ["fees", "Pricing"], ["how", "How it works"], ["about", "About"], ["contact", "Contact"]];
export function header() {
  const s = ST(), u = S.user, unread = u ? unreadCount() : 0;
  const name = S.profile?.name || u?.displayName || "";
  return `<a class="skip" href="#main">Skip to content</a>
  ${s.announcement ? `<div class="announce"><div class="wrap">${esc(s.announcement)}</div></div>` : ""}
  <header class="site-head"><div class="wrap head-row">
    <a class="brand" href="#/" aria-label="${esc(s.name)}, home">${logoHTML(s.logo)}<span class="brand-name"><b>${esc(shortName())}</b><small>${shortName() !== s.name ? "Chef Academy" : ""}</small></span></a>
    ${S.courses.length ? `<div class="menu all-courses hide-md"><button class="btn btn-accent-outline" data-action="menu" aria-expanded="false" aria-haspopup="true">All Courses ${ic("down")}</button>
      <div class="menu-pop wide" hidden>${S.courses.map(c => { const t = courseTheme(c); return `<a href="#/course/${esc(c.id)}"><span class="mp-ic" style="--c1:${t.c1};--c2:${t.c2}">${dishSVG(t.dish, "")}</span><span><b>${esc(c.title)}</b><small>${lessonCount(c.lessons.length)} · ${esc(c.level || "All levels")}</small></span></a>`; }).join("")}</div></div>` : ""}
    <nav class="nav" aria-label="Main">${NAV.map(([id, l]) => `<a href="#/" data-then="${id}">${l}</a>`).join("")}</nav>
    <div class="head-cta">${u ? `
      <a class="icon-btn" href="#/notifications" aria-label="Notifications${unread ? `, ${unread} unread` : ""}">${ic("bell")}${unread ? `<i>${unread}</i>` : ""}</a>
      <div class="menu"><button class="avatar-btn" data-action="menu" aria-expanded="false" aria-haspopup="true" aria-label="Account menu">${avatar(name || u.email || "S")}<span class="hide-sm">${esc(name.split(" ")[0] || "Account")}</span>${ic("down")}</button>
        <div class="menu-pop" hidden><div class="who"><b>${esc(name || "Student")}</b><small>${esc(u.email || "")}</small></div>
          ${S.isAdmin ? `<a href="#/admin">${ic("grid")}Admin panel</a>` : ""}
          <a href="#/dashboard">${ic("book")}My classes</a><a href="#/payments">${ic("rupee")}Payments</a><a href="#/profile">${ic("user")}Profile</a>
          <button data-action="logout">${ic("back")}Log out</button></div></div>
      <a class="btn btn-dark btn-sm hide-sm" href="#/dashboard">My classes</a>` : `
      <a class="btn btn-dark" href="#/login">Login/Register</a>`}
      <button class="menu-btn" data-action="mobile-nav" aria-expanded="false" aria-controls="mobile-nav" aria-label="Menu">${ic("menu")}</button>
    </div>
  </div>
  <nav class="mobile-nav" id="mobile-nav" aria-label="Main">${NAV.map(([id, l]) => `<a href="#/" data-then="${id}">${l}</a>`).join("")}${u ? `<a href="#/dashboard">My classes</a>` : `<a href="#/register">Create free account</a>`}</nav>
  </header>`;
}
/** App-style tab bar on phones, for students who are logged in. */
function tabbar() {
  if (!S.user) return "";
  const h = location.hash.replace(/^#\/?/, "").split(/[/?]/)[0];
  const n = unreadCount();
  const tab = (href, icon, label, on, extra = "") => `<a href="${href}" ${extra} ${on ? 'aria-current="page"' : ""}>${ic(icon)}<span>${label}</span></a>`;
  return `<nav class="tabbar" aria-label="Quick links">
    ${tab("#/", "home", "Home", h === "")}
    ${tab("#/", "search", "Courses", h === "course", 'data-then="courses"')}
    ${tab("#/dashboard", "book", "My classes", h === "dashboard" || h === "learn")}
    ${tab("#/notifications", "bell", n ? `Alerts (${n})` : "Alerts", h === "notifications")}
    ${tab("#/profile", "user", "Account", h === "profile" || h === "payments")}
  </nav>`;
}
export function footer() {
  const s = ST(), so = s.socials || {};
  const social = [["Instagram", so.instagram], ["YouTube", so.youtube], ["Facebook", so.facebook]].filter(x => x[1]);
  return `<footer class="site-foot"><div class="wrap">
    <div class="foot-grid">
      <div class="foot-brand"><a class="brand" href="#/">${logoHTML(s.logo)}<span class="brand-name"><b>${esc(shortName())}</b><small>${shortName() !== s.name ? "Chef Academy" : ""}</small></span></a>
        <p>${esc(s.tagline)}. Video lessons with a recipe card for every dish.</p>
        <div class="foot-cta"><a class="btn btn-light btn-sm" href="tel:${esc(digits(s.phone))}">${ic("phone")}${esc(prettyPhone(s.phone))}</a><a class="btn btn-wa btn-sm" href="${waLink()}" target="_blank" rel="noopener">${ic("chat")}WhatsApp</a></div></div>
      <div><h2 class="foot-h">Courses</h2>${S.courses.slice(0, 6).map(c => `<a href="#/course/${esc(c.id)}">${esc(c.title)}</a>`).join("") || `<a href="#/" data-then="courses">All courses</a>`}</div>
      <div><h2 class="foot-h">Academy</h2><a href="#/" data-then="fees">Pricing</a><a href="#/" data-then="how">How it works</a><a href="#/" data-then="about">About us</a><a href="#/" data-then="faq">FAQ</a><a href="#/" data-then="contact">Contact</a></div>
      <div><h2 class="foot-h">Students</h2><a href="#/register">Create account</a><a href="#/login">Log in</a><a href="#/dashboard">My classes</a><a href="#/payments">Payment history</a>${social.map(([n, l]) => `<a href="${esc(safeUrl(l))}" target="_blank" rel="noopener">${n}</a>`).join("")}</div>
    </div>
    <div class="foot-bottom"><span>© ${new Date().getFullYear()} ${esc(s.name)}. All rights reserved.</span><span>${ic("clock")} ${esc(s.timings)} · <a href="#/admin">Staff login</a></span></div>
  </div>
  <a class="wa-float ${S.user ? "lifted" : ""}" href="${waLink(`Namaste, I would like to know about the cooking classes at ${s.name}.`)}" target="_blank" rel="noopener" aria-label="Chat with the academy on WhatsApp">${ic("chat")}</a></footer>
  ${tabbar()}`;
}
export const page = body => header() + `<main id="main" tabindex="-1" class="${S.user ? "has-tabbar" : ""}">${body}</main>` + footer();

/* ---------- home ---------- */
const matches = (c, q) => !q || [c.title, c.hi, c.blurb, ...(c.lessons || []).map(l => l.t)].join(" ").toLowerCase().includes(q.toLowerCase());
const DOODLES = `<svg class="doodles" viewBox="0 0 1200 520" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <g transform="translate(70 70) rotate(-12)"><path d="M0 30h44a22 18 0 01-44 0z"/><path d="M14 18c-2-3 2-4 0-7M28 18c-2-3 2-4 0-7"/></g>
  <g transform="translate(180 300) rotate(10)"><path d="M6 0c12 6 20 20 18 40-8-10-18-14-28-14C2 14 2 6 6 0z"/><path d="M6 0c-3-4-8-5-12-3"/></g>
  <g transform="translate(1080 90) rotate(14)"><path d="M10 0v34M0 34h20l-3 14H3z"/><path d="M4 0h12"/></g>
  <g transform="translate(1010 360) rotate(-8)"><circle cx="18" cy="18" r="16"/><circle cx="12" cy="14" r="3"/><circle cx="24" cy="20" r="3"/><circle cx="15" cy="25" r="2"/></g>
  <g transform="translate(330 60)"><path d="M0 10l6-6 6 6-6 6z"/></g><g transform="translate(860 40)"><path d="M0 10l6-6 6 6-6 6z"/></g>
  <g transform="translate(60 420)"><circle cx="6" cy="6" r="5"/></g><g transform="translate(1150 250)"><circle cx="6" cy="6" r="5"/></g>
  <g transform="translate(900 470) rotate(20)"><path d="M0 8c8-10 22-10 30 0M4 14c6-6 16-6 22 0"/></g>
</svg>`;
export function viewHome(ui) {
  const s = ST(), cs = S.courses, plans = activePlans(), chef = s.chef || {};
  const lessons = cs.reduce((n, c) => n + c.lessons.length, 0);
  const minutes = cs.reduce((n, c) => n + totalMinutes(c), 0);
  const monthly = monthlyPlan(), fp = featuredPlan();
  const freeCourse = cs.find(c => c.isFree || freeLessonOf(c));
  return page(`
  <section class="hero has-chef">${DOODLES}<div class="wrap hero-in">
    <div class="hero-copy">
      <h1>${esc(s.headline)}</h1>
      <p class="hi-line">${esc(s.hiLine)}</p>
      <div class="badges"><span class="bdg b-green">${ic("play")}Free demo lesson</span><span class="bdg b-blue"><b class="hi">हिंदी</b> Hindi classes</span><span class="bdg b-peach">${ic("note")}Recipe card with every lesson</span></div>
      <div class="hero-ctas"><a class="btn btn-dark btn-xl" href="${S.user ? "#/dashboard" : "#/register"}">${S.user ? "Go to my classes" : "Get Started"}${ic("arrow")}</a>${freeCourse ? `<button class="btn btn-outline btn-xl" data-action="free-lesson">${ic("play")}Watch a free lesson</button>` : ""}</div>
    </div>
    ${chef.photo ? `<figure class="hero-chef"><img src="${esc(chef.photo)}" alt="${esc(chef.name || "Head chef")}"><figcaption><b>${esc(chef.name || "")}</b>${esc(chef.title || "")}</figcaption></figure>`
      : `<figure class="hero-chef mascot"><span class="m-ring" aria-hidden="true"></span><img src="/img/chef-mascot.webp" alt="Illustration of a smiling chef" width="408" height="574" fetchpriority="high"><span class="m-tag t1" aria-hidden="true">${ic("play")}Free demo</span><span class="m-tag t2 hi" aria-hidden="true">हिंदी में</span></figure>`}
  </div>
  <div class="wrap"><form class="big-search" data-form="search" role="search">${ic("search")}<label class="sr" for="q-hero">Search for dishes or courses</label><input id="q-hero" name="q" type="search" placeholder="Search for dishes, e.g. paneer, cake, samosa" autocomplete="off" value="${esc(ui.q || "")}"><button class="btn btn-dark" type="submit">Search</button></form></div>
  </section>

  <section class="section explore-sec" id="courses" aria-labelledby="courses-h"><div class="wrap">
    ${explorer(ui)}
  </div></section>

  <section class="section numbers" aria-label="The academy in numbers"><div class="wrap">
    ${sec("nums", "", "Everything you need to learn cooking at home", "Recorded classes you can watch any time, on any device.", "", "center")}
    <div class="num-grid">
      <div class="nb n1 rv"><span>${ic("book")}</span><b>${cs.length || "—"}</b><small>Courses</small></div>
      <div class="nb n2 rv"><span>${ic("video")}</span><b>${lessons || "—"}</b><small>Video lessons</small></div>
      <div class="nb n3 rv"><span>${ic("clock")}</span><b>${minutes ? Math.floor(minutes / 60) + "+" : "—"}</b><small>Hours of classes</small></div>
      <div class="nb n4 rv"><span>${ic("rupee")}</span><b>${monthly ? inr(monthly.price) : plans[0] ? inr(plans[0].price) : "—"}</b><small>${monthly ? "Per month, all courses" : "Plans from"}</small></div>
    </div>
  </div></section>

  <section class="section promos-sec" aria-label="Offers"><div class="wrap promos">
    ${freeCourse ? `<div class="promo p-green rv"><div><span class="promo-tag">Free for everyone</span><h3>Watch a demo class before you join</h3><p>Every course has a free lesson. No account or payment needed.</p><button class="btn btn-dark" data-action="free-lesson">${ic("play")}Watch now</button></div>${dishSVG(courseTheme(freeCourse).dish, "promo-art")}</div>` : ""}
    ${fp ? `<div class="promo p-orange rv"><div><span class="promo-tag">${esc(fp.tag || "Best for full course")}</span><h3>${esc(fp.name)} plan · ${inr(fp.price)}</h3><p>Every course for ${fp.months === 1 ? "one month" : fp.months + " months"}, with recipe cards and certificates.</p><a class="btn btn-dark" href="#/checkout/plan/${esc(fp.id)}">Enrol now${ic("arrow")}</a></div>${dishSVG("bowl", "promo-art")}</div>` : ""}
  </div></section>

  <section class="section tint" id="how" aria-labelledby="how-h"><div class="wrap">
    ${sec("how", "How it works", "Start cooking in 4 simple steps", "", "", "center")}
    <ol class="flow">
      <li class="rv"><span>1</span><div>${ic("user")}</div><b>Create a free account</b><p>Name, mobile number and email. Takes a minute.</p></li>
      <li class="rv"><span>2</span><div>${ic("tag")}</div><b>Choose a plan</b><p>Monthly, or a longer plan to finish every course.</p></li>
      <li class="rv"><span>3</span><div>${ic("qr")}</div><b>Pay by UPI</b><p>Scan the QR code with PhonePe, GPay or Paytm and enter the reference number.</p></li>
      <li class="rv"><span>4</span><div>${ic("play")}</div><b>Start learning</b><p>Every course opens in your account once the payment is confirmed.</p></li>
    </ol>
  </div></section>

  ${plans.length ? `<section class="section" id="fees" aria-labelledby="fees-h"><div class="wrap">
    ${sec("fees", "Pricing", "Simple pricing, every course included", "Pick how long you want access. Renew early and the new time is added on top.", "", "center")}
    <div class="plans ${plans.length === 1 ? "single" : ""}">${plans.map(planCard).join("")}</div>
    <p class="fee-note">${ic("shield")}Payment goes directly to the academy's UPI account. Classes open as soon as it is confirmed.</p>
  </div></section>` : `<span id="fees"></span>`}

  <section class="section tint" id="why" aria-labelledby="why-h"><div class="wrap">
    ${sec("why", "Learning experience", "Made for learning in your own kitchen", "", "", "center")}
    <div class="feat-grid">
      ${feat("note", "f1", "Recipe card under every lesson", "Quantities and the method are written out, so you can cook without pausing the video.")}
      ${feat("trend", "f2", "Track your progress", "Mark lessons complete and continue from where you stopped, on any device.")}
      ${feat("award", "f3", "Certificate on completion", "Finish every lesson of a course and download a certificate in your name.")}
      ${feat("mobile", "f4", "Phone, tablet or laptop", "Prop your phone up in the kitchen, or watch on a bigger screen.")}
      ${feat("lang", "f5", "Taught in Hindi", "Ingredient names in Hindi and English, explained step by step.")}
      ${feat("chat", "f6", "Help on WhatsApp", `Questions about a plan or payment? Message ${esc(prettyPhone(s.phone))}.`)}
    </div>
  </div></section>

  ${aboutSection(s)}

  ${S.reviews.length ? `<section class="section tint" aria-labelledby="rev-h"><div class="wrap">${sec("rev", "Students", "What our students say", "", "", "center")}
    <div class="reviews">${S.reviews.slice(0, 6).map(r => `<figure class="review rv">${r.rating ? `<span class="stars" aria-label="${r.rating} out of 5">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span>` : ""}<blockquote>${esc(r.text)}</blockquote><figcaption class="by">${r.photo ? `<img src="${esc(r.photo)}" alt="">` : avatar(r.name || "?")}<span>${esc(r.name)}<small>${esc(r.city || "")}</small></span></figcaption></figure>`).join("")}</div></div></section>` : ""}

  <section class="section book-band" id="contact" aria-labelledby="contact-h"><div class="wrap book">
    <div class="book-copy">
      <span class="eyebrow light">Talk to the academy</span><h2 id="contact-h">Not sure which course to pick?</h2>
      <p>Leave your number and the academy will call you back to help you choose.</p>
      <ul><li>${ic("phone")}<a href="tel:${esc(digits(s.phone))}">${esc(prettyPhone(s.phone))}</a></li><li>${ic("chat")}<a href="${waLink()}" target="_blank" rel="noopener">Message on WhatsApp</a></li><li>${ic("clock")}${esc(s.timings)}</li>${s.address ? `<li>${ic("pin")}<span>${esc(s.address)}${s.mapLink ? ` · <a href="${esc(safeUrl(s.mapLink))}" target="_blank" rel="noopener">Map</a>` : ""}</span></li>` : ""}${s.email ? `<li>${ic("note")}<a href="mailto:${esc(s.email)}">${esc(s.email)}</a></li>` : ""}</ul>
    </div>
    <form class="book-card form" data-form="enquiry" novalidate aria-labelledby="enq-title">
      <div class="bc-head"><h3 id="enq-title">${callbackEnabled() ? "Get a call in 1 minute" : "Book a free call back"}</h3><p>${callbackEnabled() ? "Fill in your details and the academy's assistant will call you right away." : "Usually answered the same working day."}</p></div>
      <div class="field"><label for="eq-name">Your name</label><input class="input" id="eq-name" name="name" autocomplete="name" required maxlength="80" placeholder="Enter your name"></div>
      <div class="field"><label for="eq-phone">Mobile number</label><div class="phone-in"><span>+91</span><input class="input" id="eq-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" required placeholder="10-digit mobile number"></div></div>
      <div class="field"><label for="eq-msg">Which course interests you? <span class="muted">(optional)</span></label><textarea class="textarea" id="eq-msg" name="msg" maxlength="1000" placeholder="For example, baking or Rajasthani food"></textarea></div>
      <p class="form-msg bad" data-err role="alert" hidden></p>
      <button class="btn btn-brand btn-lg btn-block" type="submit">${callbackEnabled() ? `${ic("phone")}Call me now` : "Request a call back"}</button>
      ${callbackEnabled() ? `<p class="consent">${ic("info")}By submitting, you agree to get a call on this number from the academy's AI call assistant (9 am to 9 pm).</p>` : ""}
    </form>
  </div></section>

  <section class="section" id="faq" aria-labelledby="faq-h"><div class="wrap faq-wrap">
    ${sec("faq", "FAQ", "Frequently asked questions", "", "", "center")}
    <div class="faq">${(s.faqs || []).map((f, i) => `<details ${i === 0 ? "open" : ""}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("")}</div>
    <p class="faq-more">Still have a question? <a href="${waLink()}" target="_blank" rel="noopener">Ask on WhatsApp</a></p>
  </div></section>`);
}
const feat = (icon, cls, title, text) => `<article class="feat ${cls} rv"><span>${ic(icon)}</span><h3>${title}</h3><p>${text}</p></article>`;

/** Two-pane course explorer: categories on the left, level tabs and course cards on the right. */
function explorer(ui) {
  const cs = S.courses, q = ui.q || "";
  const catOf = c => courseTheme(c).cat;
  const cats = CATEGORIES.filter(([name]) => cs.some(c => catOf(c) === name));
  const hasFree = cs.some(c => c.isFree || freeLessonOf(c));
  if (ui.cat && ui.cat !== "all" && ui.cat !== "free" && !cats.some(([n]) => n === ui.cat)) ui.cat = "all";
  const cat = ui.cat || "all";
  const inCat = cs.filter(c => cat === "all" || (cat === "free" ? c.isFree || freeLessonOf(c) : catOf(c) === cat));
  const levels = ["All", ...new Set(inCat.map(c => c.level).filter(Boolean))];
  if (!levels.includes(ui.level)) ui.level = "All";
  const shown = inCat.filter(c => (ui.level === "All" || c.level === ui.level) && matches(c, q));
  const catBtn = (key, label, dish, n) => `<button class="cat" data-action="cat" data-k="${esc(key)}" aria-pressed="${cat === key}"><span class="cat-ic ${key === "all" ? "all" : ""}">${key === "all" ? ic("grid") : key === "free" ? ic("play") : dishSVG(dish, "")}</span><span>${esc(label)}</span><small>${n}</small>${ic("arrow")}</button>`;
  return `${sec("courses", "Courses", "Explore our courses", "One plan opens every course. Start anywhere and switch whenever you like.")}
    ${cs.some(c => c.sample) ? `<p class="notice wait slim">${ic("info")}<span>Courses marked <span class="sample-tag">Sample</span> show how the website works. The academy will replace them with its own classes.</span></p>` : ""}
    ${cs.length ? `<div class="explorer">
      <div class="cats" role="group" aria-label="Course categories">
        ${catBtn("all", "All courses", "", cs.length)}
        ${cats.map(([name, dish]) => catBtn(name, name, dish, cs.filter(c => catOf(c) === name).length)).join("")}
        ${hasFree ? catBtn("free", "Free demo lessons", "", cs.filter(c => c.isFree || freeLessonOf(c)).length) : ""}
      </div>
      <div class="ex-main">
        <div class="ex-top">
          ${levels.length > 2 ? `<div class="tabs" role="group" aria-label="Filter by level">${levels.map(l => `<button data-level="${esc(l)}" aria-pressed="${ui.level === l}">${esc(l)}</button>`).join("")}</div>` : `<div class="tabs"><button aria-pressed="true">All</button></div>`}
          <div class="mini-search">${ic("search")}<label class="sr" for="q-courses">Filter courses</label><input id="q-courses" type="search" data-filter="courses" placeholder="Search" value="${esc(q)}" autocomplete="off"></div>
        </div>
        ${shown.length ? `<div class="batch-grid">${shown.map(batchCard).join("")}</div>`
          : emptyBox("search", q ? `No course matches “${esc(q)}”` : "No courses here yet", "Try another dish or category.", `<button class="btn btn-outline" data-action="clear-search">Show all courses</button>`)}
      </div>
    </div>` : emptyBox("book", "Courses are being prepared", `The first classes will appear here soon. For details, call ${esc(prettyPhone(ST().phone))}.`)}`;
}
function batchCard(c) {
  const t = courseTheme(c), prog = S.user ? courseProgress(c) : null;
  const free = freeLessonOf(c), open = canOpenCourse(c), mp = monthlyPlan();
  return `<article class="course-item batch rv" style="--c1:${t.c1};--c2:${t.c2}">
    <a class="poster" href="#/course/${esc(c.id)}" tabindex="-1" aria-hidden="true">
      ${c.cover && !c.cover.startsWith("/img/") ? `<img class="cover" src="${esc(c.cover)}" alt="" loading="lazy">` : `
      <span class="p-copy"><span class="p-tag">${free || c.isFree ? `${ic("play")}FREE DEMO INSIDE` : "RECORDED COURSE"}</span>
      <span class="p-title">${esc(c.title)}</span>
      <span class="p-hi">${esc(c.hi || "")}</span>
      <span class="p-pill">${lessonCount(c.lessons.length)} · Recipe cards</span></span>
      <span class="p-disc"></span>${dishSVG(t.dish, "p-art")}`}
    </a>
    <div class="b-body">
      <div class="b-row"><span class="b-cat">${esc(t.cat)}</span><span class="b-tags">${sampleTag(c)}<span class="b-lang">HINDI</span></span></div>
      <h3><a href="#/course/${esc(c.id)}">${esc(c.title)}</a></h3>
      <ul class="b-facts"><li>${ic("award")}For ${esc((c.level || "All levels").toLowerCase() === "all levels" ? "all levels" : (c.level || "").toLowerCase() + "s")}</li><li>${ic("video")}${lessonCount(c.lessons.length)} · ${hrs(totalMinutes(c))}</li></ul>
      ${prog?.n ? `<div class="cc-prog"><span class="progress"><i style="width:${prog.pct}%"></i></span><small>${prog.pct}% done</small></div>` : ""}
      <div class="b-buy">
        ${open ? `<div class="b-price"><b class="ok-t">${c.isFree ? "Free course" : "Unlocked"}</b><small>${c.isFree ? "Open for everyone" : "Included in your plan"}</small></div><a class="btn btn-dark" href="#/learn/${esc(c.id)}">${prog?.n ? "Continue" : "Start"}</a>`
          : `<div class="b-price"><b>${mp ? inr(mp.price) : c.price > 0 ? inr(c.price) : "—"}${mp ? "<small>/month</small>" : ""}</b><small>${mp ? "All courses included" : "This course"}</small></div><a class="btn btn-dark" href="#/course/${esc(c.id)}">Enrol Now</a>`}
        <a class="btn btn-square" href="#/course/${esc(c.id)}" aria-label="Details of ${esc(c.title)}">${ic("arrow")}</a>
      </div>
    </div>
  </article>`;
}
function planCard(p) {
  const pop = !!p.tag;
  const perMonth = p.months > 1 ? Math.round(p.price / p.months) : 0;
  return `<div class="plan rv ${pop ? "pop" : ""}">
    ${pop ? `<span class="plan-badge">${ic("star")}${esc(p.tag)}</span>` : ""}
    <div class="plan-top"><span class="plan-ic">${ic(pop ? "award" : "cal")}</span><div><h3>${esc(p.name)}</h3><span class="hi">${esc(p.hi || "")}</span></div></div>
    <div class="price"><b>${inr(p.price)}</b><span>${p.months === 1 ? "/ month" : `for ${p.months} months`}</span></div>
    <p class="per">${perMonth ? `About ${inr(perMonth)} a month, paid once` : "Renew each month, stop any time"}</p>
    <ul class="ticks">${(p.features || []).map(f => `<li>${ic("check")}<span>${esc(f)}</span></li>`).join("")}</ul>
    <a class="btn ${pop ? "btn-brand" : "btn-dark"} btn-lg btn-block" href="#/checkout/plan/${esc(p.id)}">Choose ${esc(p.name.toLowerCase())}${ic("arrow")}</a>
  </div>`;
}
function aboutSection(s) {
  const chef = s.chef || {};
  return `<section class="section" id="about" aria-labelledby="about-h"><div class="wrap about">
    <div class="about-text">
      <span class="eyebrow">About us</span><h2 id="about-h">${esc(s.name)}</h2>
      <p>${esc(s.about)}</p>
      ${chef.name ? `<div class="chef-card">${chef.photo ? `<img src="${esc(chef.photo)}" alt="${esc(chef.name)}" loading="lazy">` : avatar(chef.name)}<div><b>${esc(chef.name)}</b><small>${esc([chef.title, chef.years ? `${chef.years} years of experience` : ""].filter(Boolean).join(" · "))}</small>${chef.bio ? `<p>${esc(chef.bio)}</p>` : ""}</div></div>` : ""}
      <div class="about-cta"><a class="btn btn-dark" href="#/" data-then="courses">Browse courses</a><a class="btn btn-outline" href="${waLink()}" target="_blank" rel="noopener">${ic("chat")}Talk to us</a></div>
    </div>
    ${s.gallery?.length ? `<div class="gallery">${s.gallery.slice(0, 4).map(g => `<img src="${esc(g)}" alt="At the academy" loading="lazy">`).join("")}</div>`
      : `<div class="glance rv"><span class="glance-hi" aria-hidden="true">${esc(s.hi)}</span>
        <dl>
          <div><dt>${ic("lang")}Language</dt><dd>Hindi</dd></div>
          <div><dt>${ic("video")}Format</dt><dd>Recorded video lessons</dd></div>
          <div><dt>${ic("note")}With every lesson</dt><dd>A written recipe card</dd></div>
          <div><dt>${ic("clock")}Office hours</dt><dd>${esc(s.timings)}</dd></div>
          <div><dt>${ic("phone")}Help</dt><dd>${esc(prettyPhone(s.phone))}</dd></div>
        </dl></div>`}
  </div></section>`;
}

/* ---------- course page ---------- */
export function viewCourse(id) {
  const c = S.courses.find(x => x.id === id);
  if (!c) return page(`<div class="wrap" style="padding-block:3rem">${emptyBox("book", "Course not found", "It may have been renamed or removed.", `<a class="btn btn-dark" href="#/" data-then="courses">See all courses</a>`)}</div>`);
  const open = canOpenCourse(c), a = accessOf(S.access);
  const freeLesson = freeLessonOf(c);
  const plans = activePlans(), fp = featuredPlan();
  const prog = S.user ? courseProgress(c) : null;
  const until = c.isFree ? 0 : a.courses[c.id] || a.allUntil;
  const done = S.progress?.done?.[c.id] || {};
  const th = courseTheme(c);
  return page(`<section class="course-hero" style="--c1:${th.c1};--c2:${th.c2}"><div class="wrap ch-grid">
    <div class="course-head">
      <nav class="crumb" aria-label="Breadcrumb"><a href="#/">Home</a><span aria-hidden="true">›</span><a href="#/" data-then="courses">Courses</a><span aria-hidden="true">›</span><span>${esc(c.title)}</span></nav>
      <div class="b-row"><span class="b-cat">${esc(th.cat)}</span><span class="b-tags">${sampleTag(c)}<span class="b-lang">HINDI</span></span></div>
      <h1>${esc(c.title)}</h1>
      <span class="hi">${esc(c.hi || "")}</span>
      <p class="lede">${esc(c.blurb || "")}</p>
      <div class="pills"><span>${ic("video")}${lessonCount(c.lessons.length)}</span><span>${ic("clock")}${hrs(totalMinutes(c))}</span><span>${ic("award")}${esc(c.level || "All levels")}</span><span>${ic("note")}Recipe cards</span></div>
      ${c.sample ? `<p class="sample-note">${ic("info")}Sample course content. The academy will replace it with its own classes.</p>` : ""}
    </div>
    <section class="buy-card" aria-label="Enrol in this course">
      <div class="buy-cover poster-sm">${cover(c)}${freeLesson && !open ? `<a class="buy-play" href="#/learn/${esc(c.id)}/${esc(freeLesson.id)}">${ic("play")}<span>Watch free preview</span></a>` : ""}</div>
      <div class="buy-body">${open ? `
        <span class="access-pill">${ic("check")}${c.isFree ? "Free course" : until && until < 4e12 ? `Unlocked until ${fdate(until)}` : "Unlocked"}</span>
        <a class="btn btn-dark btn-lg btn-block" href="#/learn/${esc(c.id)}">${prog?.n ? "Continue learning" : "Start the course"}</a>
        ${prog?.n ? `<div><span class="progress"><i style="width:${prog.pct}%"></i></span><small class="muted">${prog.n} of ${prog.total} lessons complete</small></div>` : ""}`
        : `${fp ? `<div class="buy-price"><b>${inr(fp.price)}</b><span>${fp.months === 1 ? "per month" : `for ${fp.months} months`} · all courses</span></div>
          <a class="btn btn-brand btn-lg btn-block" href="#/checkout/plan/${esc(fp.id)}">Enrol Now</a>` : ""}
          ${plans.filter(p => p !== fp).map(p => `<a class="btn btn-outline btn-block" href="#/checkout/plan/${esc(p.id)}">${esc(p.name)} plan · ${inr(p.price)}</a>`).join("")}
          ${c.price > 0 ? `<a class="btn btn-outline btn-block" href="#/checkout/course/${esc(c.id)}">This course only · ${inr(c.price)}</a>` : ""}`}
        <div class="includes"><b>This course includes</b><ul>
          <li>${ic("video")}${lessonCount(c.lessons.length)} · ${hrs(totalMinutes(c))}</li><li>${ic("note")}Recipe card with every lesson</li><li>${ic("mobile")}Watch on phone or laptop</li>${S.settings.certificates !== false ? `<li>${ic("award")}Certificate of completion</li>` : ""}</ul></div>
      </div>
    </section>
  </div></section>
  <div class="wrap course-body">
    ${c.lessons.length ? `<section class="learn-box" aria-labelledby="wyl"><h2 id="wyl">What you'll learn</h2><ul>${c.lessons.map(l => `<li>${ic("check")}<span>${esc(l.t)}</span></li>`).join("")}</ul></section>` : ""}
    <section aria-labelledby="syl"><div class="card-h"><h2 id="syl">Course content</h2><span class="muted">${lessonCount(c.lessons.length)} · ${hrs(totalMinutes(c))}</span></div>
      <ol class="lessons boxed">${c.lessons.map((l, i) => { const ok = canOpenLesson(c, l); return `<li class="lesson"><span class="idx ${done[l.id] ? "done" : ""}" aria-label="${done[l.id] ? "Completed" : `Lesson ${i + 1}`}">${done[l.id] ? ic("check") : i + 1}</span><span><span class="t">${esc(l.t)}</span><span class="d">${ic("video")}${l.dur || 0} min${l.free && !open ? ` · <span class="free">Free preview</span>` : ""}</span></span>${ok ? `<a class="btn btn-soft btn-sm" href="#/learn/${esc(c.id)}/${esc(l.id)}">${ic("play")}${l.free && !open ? "Preview" : "Watch"}</a>` : `<span class="lock">${ic("lock")}<span class="sr">Enrol to watch</span></span>`}</li>`; }).join("") || `<li class="muted" style="padding:1rem">Lessons are being added.</li>`}</ol>
    </section>
    ${c.about ? `<section aria-labelledby="abt"><h2 id="abt">About this course</h2><p class="about-c">${esc(c.about)}</p></section>` : ""}
  </div>`);
}

/* ---------- sign-in pages ---------- */
function authShell(inner) {
  const s = ST(), cs = S.courses.slice(0, 3);
  return page(`<div class="auth"><aside class="auth-side" aria-hidden="true">
      <div class="auth-side-in">
        <span class="eyebrow">${esc(s.tagline)}</span>
        <h2>Learn to cook, one lesson at a time.</h2>
        <ul><li>${ic("play")}Free demo lesson in every course</li><li>${ic("note")}Recipe card under every video</li><li>${ic("trend")}Progress saved across devices</li><li>${ic("award")}Certificate when you finish</li></ul>
        ${cs.length ? `<div class="fan">${cs.map(c => `<span>${cover(c)}</span>`).join("")}</div>` : ""}
      </div></aside>
    <div class="auth-form">${inner}</div></div>`);
}
const pwField = (id, label, auto) => `<div class="field"><label for="${id}">${label}</label><div class="pw-wrap"><input class="input" id="${id}" name="password" type="password" autocomplete="${auto}" required minlength="6"><button type="button" data-action="peek" aria-label="Show password" aria-controls="${id}">${ic("eye")}</button></div></div>`;
const googleBtn = next => `<div class="divider">or</div><button type="button" class="btn btn-google btn-block" data-action="google" data-next="${esc(next || "")}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 01-2.2 3.3v2.7h3.6c2-1.9 3.2-4.7 3.2-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0012 23z"/><path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 010-4.2V7.1H2.1a11 11 0 000 9.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.2 1.6l3.1-3.1A11 11 0 002.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>Continue with Google</button>`;
export function viewLogin(next) {
  if (S.user) { go(next ? "#/" + next : "#/dashboard"); return ""; }
  return authShell(`<form class="auth-card" data-form="login" data-next="${esc(next || "")}" novalidate>
    <div><h1>Welcome back</h1><p class="sub">Log in to continue your classes.</p></div>
    <div class="field"><label for="li-email">Email</label><input class="input" id="li-email" name="email" type="email" autocomplete="email" required placeholder="you@example.com" value="${esc(fingerprintEmail())}"></div>
    ${pwField("li-pass", "Password", "current-password")}
    <div class="small-links end"><a href="#/forgot">Forgot password?</a></div>
    <p class="form-msg bad" data-err role="alert" hidden></p>
    <button class="btn btn-dark btn-lg btn-block" type="submit">Log in</button>
    <button type="button" class="btn btn-outline btn-lg btn-block fp-btn" data-action="fp-login" hidden>${ic("finger")}Log in with fingerprint</button>
    ${googleBtn(next)}
    <p class="switch">New here? <a href="#/register${next ? "?next=" + encodeURIComponent(next) : ""}">Create a free account</a></p>
  </form>`);
}
export function viewRegister(next) {
  if (S.user) { go(next ? "#/" + next : "#/dashboard"); return ""; }
  return authShell(`<form class="auth-card" data-form="register" data-next="${esc(next || "")}" novalidate>
    <div><h1>Create your account</h1><p class="sub">Free to sign up. Watch the free lessons straight away.</p></div>
    <div class="field"><label for="rg-name">Full name</label><input class="input" id="rg-name" name="name" autocomplete="name" required maxlength="80"><span class="hint">Printed on your certificates.</span></div>
    <div class="form-row"><div class="field"><label for="rg-phone">Mobile number</label><input class="input" id="rg-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" required></div>
      <div class="field"><label for="rg-city">City <span class="muted">(optional)</span></label><input class="input" id="rg-city" name="city" autocomplete="address-level2" maxlength="60"></div></div>
    <div class="field"><label for="rg-email">Email</label><input class="input" id="rg-email" name="email" type="email" autocomplete="email" required><span class="hint">You log in with this email.</span></div>
    ${pwField("rg-pass", "Password", "new-password")}
    <p class="form-msg bad" data-err role="alert" hidden></p>
    <button class="btn btn-dark btn-lg btn-block" type="submit">Create account</button>
    <p class="switch">Already registered? <a href="#/login${next ? "?next=" + encodeURIComponent(next) : ""}">Log in</a></p>
  </form>`);
}
export function viewForgot() {
  return authShell(`<form class="auth-card" data-form="forgot" novalidate>
    <div><h1>Reset your password</h1><p class="sub">Enter the email you signed up with and we will send you a link to choose a new password.</p></div>
    <div class="field"><label for="fg-email">Email</label><input class="input" id="fg-email" name="email" type="email" autocomplete="email" required></div>
    <p class="form-msg" data-err role="alert" hidden></p>
    <button class="btn btn-dark btn-lg btn-block" type="submit">Send reset link</button>
    <p class="switch"><a href="#/login">Back to log in</a></p>
  </form>`);
}

/* ---------- email verification (6-digit code) ---------- */
const otp = { uid: "", resendAt: 0, timer: 0 };
export function viewVerifyEmail(next) {
  if (!S.user) { go("#/login"); return ""; }
  if (!needsEmailOtp()) { go(next ? "#/" + next : "#/dashboard"); return ""; }
  return page(`<div class="otp-wrap"><form class="otp-card" data-form="otp" data-next="${esc(next || "")}" novalidate>
    <span class="otp-ic">${ic("mail")}</span>
    <div><h1>Verify your email</h1><p class="sub">We sent a 6-digit code to <b>${esc(S.user.email)}</b>. Enter it below. The code expires in 5 minutes.</p></div>
    <div class="otp-boxes" role="group" aria-label="6-digit verification code">${[0, 1, 2, 3, 4, 5].map(i => `<input class="otp-box" id="otp-${i}" inputmode="numeric" pattern="[0-9]*" maxlength="1" ${i === 0 ? 'autocomplete="one-time-code"' : 'autocomplete="off"'} aria-label="Digit ${i + 1}">`).join("")}</div>
    <p class="form-msg" data-err role="alert" hidden></p>
    <button class="btn btn-dark btn-lg btn-block" type="submit">Verify email</button>
    <p class="otp-resend" id="otp-resend" aria-live="polite"></p>
    <p class="otp-help">${ic("info")}Can't find it? Check your Spam or Promotions folder.</p>
    <p class="switch">Not your email? <button type="button" class="link" data-action="logout">Log out and use another account</button></p>
  </form></div>`);
}
const otpErr = (msg, cls = "bad") => { const f = document.querySelector('[data-form="otp"]'); if (f) setErr(f, msg, cls); };
function paintResend() {
  const el = document.getElementById("otp-resend");
  if (!el) { clearInterval(otp.timer); return; }
  const left = Math.max(0, Math.ceil((otp.resendAt - Date.now()) / 1000));
  el.innerHTML = left ? `Didn't get the code? You can resend in <b class="num">${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}</b>` : `Didn't get the code? <button type="button" class="link" data-action="otp-resend">Resend code</button>`;
  if (!left) clearInterval(otp.timer);
}
function startTimer(seconds) { otp.resendAt = Date.now() + seconds * 1000; clearInterval(otp.timer); paintResend(); otp.timer = setInterval(paintResend, 1000); }
async function sendCode(silent) {
  try { const r = await sendEmailOtp(); if (r.verified) return; startTimer(r.resendIn || 60); if (!silent) otpErr(`A new code was sent to ${S.user.email}.`, "ok"); }
  catch (e) { if (e.wait) startTimer(e.wait); otpErr(e.code === "otp/wait" ? "A code was sent a moment ago. Check your inbox, or resend when the timer ends." : e.message, e.code === "otp/wait" ? "ok" : "bad"); }
}
/** Runs after the verify page renders: wires the 6 boxes and sends the first code once per sign-in. */
export function prepVerify() {
  const boxes = [...document.querySelectorAll(".otp-box")];
  if (!boxes.length) return;
  const form = boxes[0].form;
  const fill = (from, digits) => { digits.split("").slice(0, 6 - from).forEach((d, k) => { boxes[from + k].value = d; }); const nxt = boxes.find(b => !b.value) || boxes[5]; nxt.focus(); if (boxes.every(b => b.value)) form.requestSubmit(); };
  boxes.forEach((b, i) => {
    b.addEventListener("input", () => { const d = b.value.replace(/\D/g, ""); b.value = ""; if (d) fill(i, d); });
    b.addEventListener("keydown", e => {
      if (e.key === "Backspace" && !b.value && i) { boxes[i - 1].value = ""; boxes[i - 1].focus(); e.preventDefault(); }
      if (e.key === "ArrowLeft" && i) boxes[i - 1].focus();
      if (e.key === "ArrowRight" && i < 5) boxes[i + 1].focus();
    });
    b.addEventListener("paste", e => { const d = (e.clipboardData?.getData("text") || "").replace(/\D/g, ""); if (d) { e.preventDefault(); boxes.forEach(x => { x.value = ""; }); fill(0, d); } });
  });
  if (!boxes.some(b => b.value)) boxes[0].focus({ preventScroll: true });
  if (otp.uid !== S.user.uid) { otp.uid = S.user.uid; sendCode(true); } else paintResend();
}
forms.otp = async f => {
  const code = [...f.querySelectorAll(".otp-box")].map(b => b.value).join("");
  if (code.length !== 6) return otpErr("Enter all 6 digits of the code.");
  busy(f, true); setErr(f, "");
  try {
    await verifyEmailOtp(code);
    toast("Email verified.");
    go(f.dataset.next ? "#/" + f.dataset.next : "#/dashboard");
  } catch (e) {
    busy(f, false); otpErr(e.message);
    if (e.code !== "otp/network") { f.querySelectorAll(".otp-box").forEach(b => { b.value = ""; }); f.querySelector(".otp-box").focus(); }
  }
};
actions["otp-resend"] = b => { b.classList.add("busy"); sendCode(false); };

/* ---------- checkout ---------- */
const UPI_NOTE = "REGISTATION"; // spelling as given by the academy
// upi:// for the QR code (read by UPI apps); upi.pe for the button (opens the app on a phone, shows a QR on a computer)
const upiLink = amount => `upi://pay?${new URLSearchParams({ pa: ST().upi, cu: "INR", pn: ST().payee || ST().name, am: Number(amount).toFixed(2), tn: UPI_NOTE })}`;
const upiPayLink = amount => `https://upi.pe/${encodeURIComponent(ST().upi).replace("%40", "@")}/${Number(amount).toFixed(2)}?${new URLSearchParams({ pn: ST().payee || ST().name, tn: UPI_NOTE })}`;
const period = m => m ? (m === 1 ? "one month" : `${m} months`) : "lifetime";
export function viewCheckout(kind, id, ui) {
  const next = `checkout/${kind}/${id}`;
  if (!S.user) { go(`#/login?next=${encodeURIComponent(next)}`); return ""; }
  if (needsEmailOtp()) { go(`#/verify-email?next=${encodeURIComponent(next)}`); return ""; }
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
    <div class="hero-ctas" style="justify-content:center"><a class="btn btn-dark" href="#/dashboard">Go to my classes</a><a class="btn btn-outline" href="#/payments">View payments</a></div></div>`;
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
  try {
    const id = await sendEnquiry({ name: val(f, "name"), phone: val(f, "phone"), msg: val(f, "msg") });
    let msg = "Thank you. The academy will call you back.";
    if (callbackEnabled()) { setErr(f, "Connecting your call…", "ok"); const r = await requestCallback(id); if (r.message) msg = r.message; }
    f.reset(); setErr(f, msg, "ok");
  }
  catch (e) { setErr(f, friendly(e)); } finally { busy(f, false); }
};
/** Login page: show the fingerprint button only on devices that can use it. */
export async function prepFingerprintLogin() {
  const btn = document.querySelector('[data-action="fp-login"]');
  if (btn && await fingerprintAvailable()) btn.hidden = false;
}
actions["fp-login"] = async b => {
  const f = b.closest("form");
  clearInvalid(f);
  if (!EMAIL.test(val(f, "email"))) return invalid(f, "email", "Enter your email, then use your fingerprint.");
  b.classList.add("busy"); b.disabled = true; setErr(f, "");
  try { await fingerprintLogin(val(f, "email")); toast("Welcome back!"); go(nextHash(f)); }
  catch (e) { setErr(f, friendly(e)); b.classList.remove("busy"); b.disabled = false; }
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
  try { await register(d); toast("Your account is ready."); go(needsEmailOtp() ? `#/verify-email${f.dataset.next ? "?next=" + encodeURIComponent(f.dataset.next) : ""}` : nextHash(f)); }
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
      theme: { color: "#F2551B" },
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

/* ---------- course search ---------- */
const toCourses = () => requestAnimationFrame(() => document.getElementById("courses")?.scrollIntoView({ behavior: smooth(), block: "start" }));
forms.search = (f, ui, rerender) => { ui.q = val(f, "q"); ui.level = "All"; ui.cat = "all"; rerender(); toCourses(); };
actions["quick-search"] = (b, ui, rerender) => { ui.q = b.dataset.q; ui.level = "All"; rerender(); toCourses(); };
actions["clear-search"] = (b, ui, rerender) => { ui.q = ""; ui.cat = "all"; ui.level = "All"; rerender(); };
actions.cat = (b, ui, rerender) => { ui.cat = b.dataset.k; ui.level = "All"; rerender(); };
