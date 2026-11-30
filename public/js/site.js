// Public website: header, footer, home, course page, sign-in pages, checkout.
import { S, canOpenCourse, canOpenLesson, accessOf, courseProgress, register, login, googleLogin, resetPassword, logout, sendEnquiry, submitUpiPayment, gatewayStatus, createOrder, verifyPayment, friendly } from "./data.js";
import { esc, inr, fdate, digits, prettyPhone, hrs, totalMinutes, ic, avatar, cover, dishSVG, courseTheme, logoHTML, toast, qrSVG, smooth } from "./ui.js";

export const go = h => { if (location.hash !== h) location.hash = h; else window.dispatchEvent(new HashChangeEvent("hashchange")); };
export const actions = {}, forms = {};
const ST = () => S.settings;
const shortName = () => ST().name.replace(/\s*chef academy\s*$/i, "") || ST().name;
const waNumber = () => { const d = digits(ST().whatsapp || ST().phone).replace(/^0/, ""); return d.length === 10 ? "91" + d : d; };
const waLink = (text = "") => `https://wa.me/${waNumber()}${text ? "?text=" + encodeURIComponent(text) : ""}`;
export const unreadCount = () => { const seen = S.profile?.seenAt || 0; return [...S.notes.mine, ...S.notes.all].filter(n => n.createdAt > seen).length; };
export const activePlans = () => S.plans.filter(p => p.active !== false);
const featuredPlan = () => { const p = activePlans(); return p.find(x => x.tag) || p[0]; };
const sampleTag = c => c.sample ? `<span class="sample-tag" title="Sample content. The academy will replace it.">Sample</span>` : "";
const lessonCount = n => `${n} lesson${n === 1 ? "" : "s"}`;
const freeLessonOf = c => c.lessons.find(l => l.free);
export const emptyBox = (icon, title, text, cta = "") => `<div class="empty-state">${ic(icon)}<b>${title}</b>${text ? `<p>${text}</p>` : ""}${cta}</div>`;
const sec = (id, eyebrow, title, text = "", extra = "", cls = "") => `<div class="sec-head ${cls}"><div><span class="eyebrow">${eyebrow}</span><h2 id="${id}-h">${title}</h2>${text ? `<p>${text}</p>` : ""}</div>${extra}</div>`;

/* ---------- header and footer ---------- */
const NAV = [["courses", "Courses"], ["why", "Why us"], ["fees", "Pricing"], ["faq", "FAQ"], ["contact", "Contact"]];
export function header() {
  const s = ST(), u = S.user, unread = u ? unreadCount() : 0;
  const name = S.profile?.name || u?.displayName || "";
  return `<a class="skip" href="#main">Skip to content</a>
  ${s.announcement ? `<div class="announce"><div class="wrap">${esc(s.announcement)}</div></div>` : ""}
  <header class="site-head"><div class="wrap head-row">
    <a class="brand" href="#/" aria-label="${esc(s.name)}, home">${logoHTML(s.logo)}<span class="brand-name"><b>${esc(shortName())}</b><small>${shortName() !== s.name ? "Chef Academy" : ""}</small></span></a>
    <nav class="nav" aria-label="Main">${NAV.map(([id, l]) => `<a href="#/" data-then="${id}">${l}</a>`).join("")}</nav>
    <div class="head-cta">${u ? `
      <a class="icon-btn" href="#/notifications" aria-label="Notifications${unread ? `, ${unread} unread` : ""}">${ic("bell")}${unread ? `<i>${unread}</i>` : ""}</a>
      <div class="menu"><button class="avatar-btn" data-action="menu" aria-expanded="false" aria-haspopup="true" aria-label="Account menu">${avatar(name || u.email || "S")}<span class="hide-sm">${esc(name.split(" ")[0] || "Account")}</span></button>
        <div class="menu-pop" hidden><div class="who"><b>${esc(name || "Student")}</b><small>${esc(u.email || "")}</small></div>
          ${S.isAdmin ? `<a href="#/admin">${ic("grid")}Admin panel</a>` : ""}
          <a href="#/dashboard">${ic("book")}My classes</a><a href="#/payments">${ic("rupee")}Payments</a><a href="#/profile">${ic("user")}Profile</a>
          <button data-action="logout">${ic("back")}Log out</button></div></div>
      <a class="btn btn-primary btn-sm hide-sm" href="#/dashboard">My classes</a>` : `
      <a class="btn btn-quiet btn-sm hide-xs" href="#/login">Log in</a><a class="btn btn-primary btn-sm" href="#/register">Start learning</a>`}
      <button class="menu-btn" data-action="mobile-nav" aria-expanded="false" aria-controls="mobile-nav" aria-label="Menu">${ic("menu")}</button>
    </div>
  </div>
  <nav class="mobile-nav" id="mobile-nav" aria-label="Main">${NAV.map(([id, l]) => `<a href="#/" data-then="${id}">${l}</a>`).join("")}${u ? `<a href="#/dashboard">My classes</a>` : `<a href="#/login">Log in</a>`}</nav>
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
        <span class="hi">${esc(s.hiLine || s.hi)}</span></div>
      <div><h4>Courses</h4>${S.courses.slice(0, 6).map(c => `<a href="#/course/${esc(c.id)}">${esc(c.title)}</a>`).join("") || `<a href="#/" data-then="courses">All courses</a>`}</div>
      <div><h4>Academy</h4><a href="#/" data-then="fees">Pricing</a><a href="#/" data-then="how">How it works</a><a href="#/" data-then="faq">FAQ</a><a href="#/dashboard">Student login</a></div>
      <div><h4>Contact</h4><a href="tel:${esc(digits(s.phone))}">${ic("phone")}${esc(prettyPhone(s.phone))}</a><a href="${waLink()}" target="_blank" rel="noopener">${ic("chat")}WhatsApp</a>${s.email ? `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : ""}${social.map(([n, l]) => `<a href="${esc(l)}" target="_blank" rel="noopener">${n}</a>`).join("")}<span class="foot-time">${ic("clock")}${esc(s.timings)}</span></div>
    </div>
    <div class="foot-bottom"><span>© ${new Date().getFullYear()} ${esc(s.name)}. All rights reserved.</span><a href="#/admin">Staff login</a></div>
  </div></footer>
  <a class="wa-float ${S.user ? "lifted" : ""}" href="${waLink(`Namaste, I would like to know about the cooking classes at ${s.name}.`)}" target="_blank" rel="noopener" aria-label="Chat with the academy on WhatsApp">${ic("chat")}</a>
  ${tabbar()}`;
}
export const page = body => header() + `<main id="main" tabindex="-1" class="${S.user ? "has-tabbar" : ""}">${body}</main>` + footer();

/* ---------- home ---------- */
const matches = (c, q) => !q || [c.title, c.hi, c.blurb, ...(c.lessons || []).map(l => l.t)].join(" ").toLowerCase().includes(q.toLowerCase());
export function viewHome(ui) {
  const s = ST(), cs = S.courses, plans = activePlans();
  const levels = ["All", ...new Set(cs.map(c => c.level).filter(Boolean))];
  if (!levels.includes(ui.level)) ui.level = "All";
  const q = ui.q || "";
  const shown = cs.filter(c => (ui.level === "All" || c.level === ui.level) && matches(c, q));
  const lessons = cs.reduce((n, c) => n + c.lessons.length, 0);
  const minutes = cs.reduce((n, c) => n + totalMinutes(c), 0);
  const monthly = plans.filter(p => p.months === 1).sort((a, b) => a.price - b.price)[0];
  const freeCourse = cs.find(c => c.isFree || freeLessonOf(c));
  const quick = cs.slice(0, 4).map(c => c.title.split(/ and | & /)[0]);
  return page(`
  <section class="hero"><div class="wrap hero-grid">
    <div class="hero-copy">
      <span class="pill-tag"><i></i>${esc(s.tagline)}</span>
      <h1>${esc(s.headline)}</h1>
      <p class="hi-line">${esc(s.hiLine)}</p>
      <p class="lede">${esc(s.heroText)}</p>
      <form class="hero-search" data-form="search" role="search">
        ${ic("search")}<label class="sr" for="q-hero">Search courses and dishes</label>
        <input id="q-hero" name="q" type="search" placeholder="What do you want to cook? Try paneer, cake…" autocomplete="off" value="${esc(q)}">
        <button class="btn btn-primary" type="submit">Search</button>
      </form>
      ${quick.length ? `<div class="quick"><span>Popular:</span>${quick.map(t => `<button type="button" data-action="quick-search" data-q="${esc(t)}">${esc(t)}</button>`).join("")}</div>` : ""}
      <div class="hero-ctas">${freeCourse ? `<button class="btn btn-dark btn-lg" data-action="free-lesson">${ic("play")}Watch a free lesson</button>` : ""}<a class="btn btn-outline btn-lg" href="#/" data-then="fees">See pricing</a></div>
    </div>
    ${heroVisual(cs)}
  </div>
  <div class="wrap"><dl class="stats rv">
    <div><dt>Courses</dt><dd>${cs.length || "—"}</dd></div>
    <div><dt>Video lessons</dt><dd>${lessons || "—"}</dd></div>
    <div><dt>Hours of classes</dt><dd>${minutes ? Math.floor(minutes / 60) + "+" : "—"}</dd></div>
    <div><dt>Plans from</dt><dd>${monthly ? `${inr(monthly.price)}<small>/mo</small>` : plans[0] ? inr(plans[0].price) : "—"}</dd></div>
  </dl></div></section>

  <section class="section" id="courses" aria-labelledby="courses-h"><div class="wrap">
    ${sec("courses", "Courses", "Explore the courses", "One plan opens every course. Start anywhere and switch whenever you like.",
      `<div class="course-search">${ic("search")}<label class="sr" for="q-courses">Filter courses</label><input id="q-courses" type="search" data-filter="courses" placeholder="Search dishes or courses" value="${esc(q)}" autocomplete="off"></div>`)}
    ${levels.length > 2 ? `<div class="chips" role="group" aria-label="Filter by level">${levels.map(l => `<button data-level="${esc(l)}" aria-pressed="${ui.level === l}">${esc(l)}${l !== "All" ? `<span>${cs.filter(c => c.level === l).length}</span>` : ""}</button>`).join("")}</div>` : ""}
    ${cs.some(c => c.sample) ? `<p class="notice wait slim">${ic("info")}<span>Courses marked <span class="sample-tag">Sample</span> show how the website works. The academy will replace them with its own classes.</span></p>` : ""}
    ${shown.length ? `<div class="course-grid">${shown.map(courseCard).join("")}</div>`
      : cs.length ? emptyBox("search", `No course matches “${esc(q)}”`, "Try another dish, or clear the search.", `<button class="btn btn-outline" data-action="clear-search">Clear search</button>`)
      : emptyBox("book", "Courses are being prepared", `The first classes will appear here soon. For details, call ${esc(prettyPhone(s.phone))}.`)}
  </div></section>

  <section class="section tint" id="why" aria-labelledby="why-h"><div class="wrap">
    ${sec("why", "Why learn here", "Everything you need to cook with confidence", "", "", "center")}
    <div class="bento">
      <article class="bx bx-recipe rv"><div class="bx-text"><span class="bx-ic">${ic("note")}</span><h3>A recipe card under every lesson</h3><p>Quantities and method written out, so you can cook without pausing and rewinding the video.</p></div>
        <div class="mini-recipe" aria-hidden="true"><b>Baati · makes 8</b><ul><li><i>${ic("check")}</i>250 g whole wheat flour</li><li><i>${ic("check")}</i>4 tbsp ghee</li><li><i>${ic("check")}</i>½ tsp ajwain</li><li class="todo"><i></i>1 tsp salt</li></ul></div></article>
      <article class="bx bx-progress rv"><span class="bx-ic">${ic("trend")}</span><h3>See your progress</h3><p>Mark lessons complete and continue where you stopped.</p>
        <div class="ring-demo" aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9" class="bg"/><circle cx="18" cy="18" r="15.9" class="fg" stroke-dasharray="72 100"/></svg><b>72%</b></div></article>
      <article class="bx bx-hindi rv"><span class="big-hi" aria-hidden="true">हिंदी</span><h3>Taught in Hindi</h3><p>Ingredient names in Hindi and English.</p></article>
      <article class="bx bx-device rv"><span class="bx-ic">${ic("mobile")}</span><h3>Phone, tablet or laptop</h3><p>Watch in the kitchen on your phone, or on a big screen.</p></article>
      <article class="bx bx-cert rv"><span class="bx-ic">${ic("award")}</span><h3>Certificate on completion</h3><p>Finish a course and download a certificate in your name.</p></article>
      <article class="bx bx-free rv"><span class="bx-ic">${ic("play")}</span><h3>Free demo lessons</h3><p>Every course has a free lesson. No account needed.</p>${freeCourse ? `<button class="link" data-action="free-lesson">Watch one now${ic("arrow")}</button>` : ""}</article>
    </div>
  </div></section>

  <section class="section" id="how" aria-labelledby="how-h"><div class="wrap">
    ${sec("how", "How it works", "Start cooking in four steps", "", "", "center")}
    <ol class="flow">
      <li class="rv"><span>1</span><b>Create a free account</b><p>Name, mobile number and email. Takes a minute.</p></li>
      <li class="rv"><span>2</span><b>Choose a plan</b><p>Monthly, or a longer plan to finish every course.</p></li>
      <li class="rv"><span>3</span><b>Pay by UPI</b><p>Scan the QR code with any UPI app and enter the reference number.</p></li>
      <li class="rv"><span>4</span><b>Start learning</b><p>Every course opens in your account once the payment is confirmed.</p></li>
    </ol>
  </div></section>

  ${plans.length ? `<section class="section tint" id="fees" aria-labelledby="fees-h"><div class="wrap">
    ${sec("fees", "Pricing", "Simple pricing. Every course included.", "Pick how long you want access. Renew early and the new time is added on top.", "", "center")}
    <div class="plans ${plans.length === 1 ? "single" : ""}">${plans.map(planCard).join("")}</div>
    <p class="fee-note">${ic("shield")}Payment goes directly to the academy's UPI account. Your classes open as soon as it is confirmed.</p>
  </div></section>` : `<span id="fees"></span>`}

  ${aboutSection(s)}

  ${S.reviews.length ? `<section class="section" aria-labelledby="rev-h"><div class="wrap">${sec("rev", "Students", "What students say", "", "", "center")}
    <div class="reviews">${S.reviews.slice(0, 6).map(r => `<figure class="review rv">${r.rating ? `<span class="stars" aria-label="${r.rating} out of 5">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span>` : ""}<blockquote>${esc(r.text)}</blockquote><figcaption class="by">${r.photo ? `<img src="${esc(r.photo)}" alt="">` : avatar(r.name || "?")}<span>${esc(r.name)}<small>${esc(r.city || "")}</small></span></figcaption></figure>`).join("")}</div></div></section>` : ""}

  <section class="section" id="faq" aria-labelledby="faq-h"><div class="wrap faq-grid">
    <div class="side-note">${sec("faq", "FAQ", "Questions before you join", "Can't find your answer? Message the academy on WhatsApp.")}<a class="btn btn-outline" href="${waLink()}" target="_blank" rel="noopener">${ic("chat")}Ask on WhatsApp</a></div>
    <div class="faq">${(s.faqs || []).map((f, i) => `<details ${i === 0 ? "open" : ""}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("")}</div>
  </div></section>

  <section class="section contact-band" id="contact" aria-labelledby="contact-h"><div class="wrap contact">
    <div class="contact-info">
      <span class="eyebrow">Contact</span><h2 id="contact-h">Talk to the academy</h2>
      <p>Leave your number and the academy will call you back, or reach out directly.</p>
      <div class="contact-cards">
        <a href="tel:${esc(digits(s.phone))}"><span>${ic("phone")}</span><div><small>Call</small><b>${esc(prettyPhone(s.phone))}</b></div></a>
        <a href="${waLink()}" target="_blank" rel="noopener"><span>${ic("chat")}</span><div><small>WhatsApp</small><b>Send a message</b></div></a>
        <div><span>${ic("clock")}</span><div><small>Hours</small><b>${esc(s.timings)}</b></div></div>
        ${s.address ? `<div><span>${ic("pin")}</span><div><small>Address</small><b>${esc(s.address)}</b>${s.mapLink ? `<a class="link" href="${esc(s.mapLink)}" target="_blank" rel="noopener">Open in Google Maps</a>` : ""}</div></div>` : ""}
        ${s.email ? `<a href="mailto:${esc(s.email)}"><span>${ic("note")}</span><div><small>Email</small><b>${esc(s.email)}</b></div></a>` : ""}
      </div>
    </div>
    <form class="card form enquiry" data-form="enquiry" novalidate aria-labelledby="enq-title">
      <div><h3 id="enq-title">Request a call back</h3><p class="muted">Usually answered the same working day.</p></div>
      <div class="form-row"><div class="field"><label for="eq-name">Name</label><input class="input" id="eq-name" name="name" autocomplete="name" required maxlength="80"></div>
        <div class="field"><label for="eq-phone">Mobile number</label><input class="input" id="eq-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" required></div></div>
      <div class="field"><label for="eq-msg">Message <span class="muted">(optional)</span></label><textarea class="textarea" id="eq-msg" name="msg" maxlength="1000" placeholder="For example, which course you are interested in"></textarea></div>
      <p class="form-msg bad" data-err role="alert" hidden></p>
      <button class="btn btn-primary btn-lg" type="submit">Request a call back</button>
    </form>
  </div></section>`);
}

function heroVisual(cs) {
  const c = cs.find(x => x.lessons.length > 1) || cs[0];
  const lessons = c ? c.lessons.slice(0, 3) : [{ t: "Spice basics" }, { t: "Dal baati churma", dur: 28 }, { t: "Gatte ki sabzi" }];
  const now = lessons[1] || lessons[0];
  const th = c ? courseTheme(c) : { dish: "thali", c1: "#FF7A1A", c2: "#D9341E" };
  const dur = Number(now.dur || 24);
  return `<div class="hero-visual" aria-hidden="true">
    <div class="glow"></div>
    <div class="mock">
      <div class="mock-player" style="--c1:${th.c1};--c2:${th.c2}">${dishSVG(th.dish, "mock-art")}<span class="mock-chip">${esc(c?.hi || "राजस्थानी रसोई")}</span>
        <div class="mock-ctrl"><span class="mock-play">${ic("play")}</span><span class="mock-prog"><i></i></span><span class="mock-time">${Math.round(dur * .45)}:12 / ${dur}:00</span></div></div>
      <div class="mock-body">
        <div class="mock-title"><small>${esc(c?.title || "Rajasthani Home Cooking")} · Lesson 2</small><b>${esc(now.t)}</b></div>
        <ul class="mock-list">${lessons.map((l, i) => `<li class="${i === 0 ? "ok" : i === 1 ? "now" : ""}"><span>${i === 0 ? ic("check") : i === 1 ? ic("play") : i + 1}</span>${esc(l.t)}</li>`).join("")}</ul>
      </div>
    </div>
    <div class="float f1"><span class="f-ic ok">${ic("check")}</span><span><b>Lesson complete</b><small>1 of ${c?.lessons.length || 7} done</small></span></div>
    <div class="float f2"><small>Recipe card</small><b>Ingredients</b><span class="lines"><i></i><i></i><i></i></span></div>
    <div class="float f3"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9" class="bg"/><circle cx="18" cy="18" r="15.9" class="fg" stroke-dasharray="${Math.round(100 / (c?.lessons.length || 7))} 100"/></svg><span><b>Progress</b><small>Keep going</small></span></div>
  </div>`;
}
function courseCard(c) {
  const prog = S.user ? courseProgress(c) : null;
  const free = freeLessonOf(c);
  return `<article class="course-item rv">
    <a class="cc-cover" href="#/course/${esc(c.id)}" tabindex="-1" aria-hidden="true">${cover(c)}
      <span class="cc-badges">${c.isFree ? `<span class="b-free">Free course</span>` : free ? `<span class="b-free">${ic("play")}Free preview</span>` : ""}</span></a>
    <div class="cc-body">
      <div class="cc-top"><span class="cc-level">${esc(c.level || "All levels")}</span>${sampleTag(c)}</div>
      <h3><a href="#/course/${esc(c.id)}">${esc(c.title)}</a></h3>
      <p>${esc(c.blurb || "")}</p>
      <div class="meta"><span>${ic("video")}${lessonCount(c.lessons.length)}</span><span>${ic("clock")}${hrs(totalMinutes(c))}</span><span>${ic("lang")}Hindi</span></div>
      ${prog?.n ? `<div class="cc-prog"><span class="progress"><i style="width:${prog.pct}%"></i></span><small>${prog.pct}%</small></div>` : ""}
    </div>
    <div class="cc-foot"><span>${c.isFree ? "Free" : canOpenCourse(c) ? `<span class="ok">${ic("check")}Unlocked</span>` : c.price > 0 ? `In all plans · or ${inr(c.price)}` : "Included in all plans"}</span><span class="go">${ic("arrow")}</span></div>
  </article>`;
}
function planCard(p) {
  const pop = !!p.tag;
  const perMonth = p.months > 1 ? Math.round(p.price / p.months) : 0;
  return `<div class="plan rv ${pop ? "pop" : ""}">
    ${pop ? `<span class="plan-badge">${esc(p.tag)}</span>` : ""}
    <div class="plan-top"><h3>${esc(p.name)}</h3><span class="hi">${esc(p.hi || "")}</span></div>
    <div class="price"><b>${inr(p.price)}</b><span>${p.months === 1 ? "/ month" : `for ${p.months} months`}</span></div>
    <p class="per">${perMonth ? `Works out to about ${inr(perMonth)} a month, paid once` : "Renew each month, stop any time"}</p>
    <a class="btn ${pop ? "btn-primary" : "btn-outline"} btn-lg btn-block" href="#/checkout/plan/${esc(p.id)}">Choose ${esc(p.name.toLowerCase())}</a>
    <ul class="ticks">${(p.features || []).map(f => `<li>${ic("check")}<span>${esc(f)}</span></li>`).join("")}</ul>
  </div>`;
}
function aboutSection(s) {
  const chef = s.chef || {};
  return `<section class="section" id="about" aria-labelledby="about-h"><div class="wrap about">
    <div class="about-text">
      <span class="eyebrow">About the academy</span><h2 id="about-h">${esc(s.name)}</h2>
      <p>${esc(s.about)}</p>
      ${chef.name ? `<div class="chef-card">${chef.photo ? `<img src="${esc(chef.photo)}" alt="${esc(chef.name)}" loading="lazy">` : avatar(chef.name)}<div><b>${esc(chef.name)}</b><small>${esc([chef.title, chef.years ? `${chef.years} years of experience` : ""].filter(Boolean).join(" · "))}</small>${chef.bio ? `<p>${esc(chef.bio)}</p>` : ""}</div></div>` : ""}
    </div>
    ${s.gallery?.length ? `<div class="gallery">${s.gallery.slice(0, 4).map(g => `<img src="${esc(g)}" alt="At the academy" loading="lazy">`).join("")}</div>`
      : `<div class="glance rv"><span class="glance-hi" aria-hidden="true">${esc(s.hi)}</span>
        <dl>
          <div><dt>${ic("lang")}Language</dt><dd>Hindi</dd></div>
          <div><dt>${ic("video")}Format</dt><dd>Recorded video lessons</dd></div>
          <div><dt>${ic("note")}With every lesson</dt><dd>A written recipe card</dd></div>
          <div><dt>${ic("phone")}Help</dt><dd>${esc(prettyPhone(s.phone))}</dd></div>
        </dl></div>`}
  </div></section>`;
}

/* ---------- course page ---------- */
export function viewCourse(id) {
  const c = S.courses.find(x => x.id === id);
  if (!c) return page(`<div class="wrap" style="padding-block:3rem">${emptyBox("book", "Course not found", "It may have been renamed or removed.", `<a class="btn btn-primary" href="#/" data-then="courses">See all courses</a>`)}</div>`);
  const open = canOpenCourse(c), a = accessOf(S.access);
  const freeLesson = freeLessonOf(c);
  const plans = activePlans(), fp = featuredPlan();
  const prog = S.user ? courseProgress(c) : null;
  const until = c.isFree ? 0 : a.courses[c.id] || a.allUntil;
  const done = S.progress?.done?.[c.id] || {};
  const th = courseTheme(c);
  return page(`<section class="course-hero" style="--c1:${th.c1};--c2:${th.c2}"><div class="wrap ch-grid">
    <div class="course-head">
      <nav class="crumb" aria-label="Breadcrumb"><a href="#/" data-then="courses">Courses</a><span aria-hidden="true">›</span><span>${esc(c.title)}</span></nav>
      <div class="cc-top"><span class="cc-level">${esc(c.level || "All levels")}</span>${sampleTag(c)}</div>
      <h1>${esc(c.title)}</h1>
      <span class="hi">${esc(c.hi || "")}</span>
      <p class="lede">${esc(c.blurb || "")}</p>
      <div class="pills"><span>${ic("video")}${lessonCount(c.lessons.length)}</span><span>${ic("clock")}${hrs(totalMinutes(c))}</span><span>${ic("lang")}Hindi</span><span>${ic("note")}Recipe cards</span></div>
      ${c.sample ? `<p class="sample-note">${ic("info")}Sample course content. The academy will replace it with its own classes.</p>` : ""}
    </div>
    <aside class="buy-card">
      <div class="buy-cover">${cover(c)}${freeLesson && !open ? `<a class="buy-play" href="#/learn/${esc(c.id)}/${esc(freeLesson.id)}" aria-label="Watch the free lesson">${ic("play")}<span>Free preview</span></a>` : ""}</div>
      <div class="buy-body">${open ? `
        <span class="access-pill">${ic("check")}${c.isFree ? "Free course" : until && until < 4e12 ? `Unlocked until ${fdate(until)}` : "Unlocked"}</span>
        <a class="btn btn-primary btn-lg btn-block" href="#/learn/${esc(c.id)}">${prog?.n ? "Continue learning" : "Start the course"}</a>
        ${prog?.n ? `<div><span class="progress"><i style="width:${prog.pct}%"></i></span><small class="muted">${prog.n} of ${prog.total} lessons complete</small></div>` : ""}`
        : `${fp ? `<div class="buy-price"><b>${inr(fp.price)}</b><span>${fp.months === 1 ? "per month" : `for ${fp.months} months`} · all courses</span></div>
          <a class="btn btn-primary btn-lg btn-block" href="#/checkout/plan/${esc(fp.id)}">Enrol now</a>` : ""}
          ${plans.filter(p => p !== fp).map(p => `<a class="btn btn-outline btn-block" href="#/checkout/plan/${esc(p.id)}">${esc(p.name)} plan · ${inr(p.price)}</a>`).join("")}
          ${c.price > 0 ? `<a class="btn btn-outline btn-block" href="#/checkout/course/${esc(c.id)}">This course only · ${inr(c.price)}</a>` : ""}
          ${freeLesson ? `<a class="link center" href="#/learn/${esc(c.id)}/${esc(freeLesson.id)}">${ic("play")}Watch the free lesson first</a>` : ""}`}
        <div class="includes"><b>This course includes</b><ul>
          <li>${ic("video")}${lessonCount(c.lessons.length)} · ${hrs(totalMinutes(c))}</li><li>${ic("note")}Recipe card with every lesson</li><li>${ic("mobile")}Watch on phone or laptop</li>${S.settings.certificates !== false ? `<li>${ic("award")}Certificate of completion</li>` : ""}</ul></div>
      </div>
    </aside>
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
        <span class="pill-tag light"><i></i>${esc(s.tagline)}</span>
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
    <div class="field"><label for="li-email">Email</label><input class="input" id="li-email" name="email" type="email" autocomplete="email" required></div>
    ${pwField("li-pass", "Password", "current-password")}
    <div class="small-links end"><a href="#/forgot">Forgot password?</a></div>
    <p class="form-msg bad" data-err role="alert" hidden></p>
    <button class="btn btn-primary btn-lg btn-block" type="submit">Log in</button>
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
    <button class="btn btn-primary btn-lg btn-block" type="submit">Create account</button>
    <p class="switch">Already registered? <a href="#/login${next ? "?next=" + encodeURIComponent(next) : ""}">Log in</a></p>
  </form>`);
}
export function viewForgot() {
  return authShell(`<form class="auth-card" data-form="forgot" novalidate>
    <div><h1>Reset your password</h1><p class="sub">Enter the email you signed up with and we will send you a link to choose a new password.</p></div>
    <div class="field"><label for="fg-email">Email</label><input class="input" id="fg-email" name="email" type="email" autocomplete="email" required></div>
    <p class="form-msg" data-err role="alert" hidden></p>
    <button class="btn btn-primary btn-lg btn-block" type="submit">Send reset link</button>
    <p class="switch"><a href="#/login">Back to log in</a></p>
  </form>`);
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
forms.search = (f, ui, rerender) => { ui.q = val(f, "q"); ui.level = "All"; rerender(); toCourses(); };
actions["quick-search"] = (b, ui, rerender) => { ui.q = b.dataset.q; ui.level = "All"; rerender(); toCourses(); };
actions["clear-search"] = (b, ui, rerender) => { ui.q = ""; rerender(); };
