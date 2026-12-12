// Shared helpers: formatting, icons, course covers, toast, dialogs, image resizing, CSV, QR, video links.
export const DAY = 864e5;
export const LIFETIME = 4102444800000; // 1 Jan 2100
export const inr = n => "₹" + Number(n || 0).toLocaleString("en-IN");
export const fdate = t => t ? new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
export const fshort = t => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
export const ftime = t => new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/** Only lets safe link types through (web pages, in-site pages, phone, email, WhatsApp, UPI). Blocks javascript: and data: links. */
export const safeUrl = u => { const s = String(u ?? "").trim(); return /^(https?:\/\/|#\/|\/(?!\/)|tel:|mailto:|upi:)/i.test(s) ? s : "#"; };
export const digits = s => String(s || "").replace(/\D/g, "");
export const prettyPhone = p => { const d = digits(p); if (d.length === 11 && d[0] === "0") return "0" + d.slice(1, 6) + " " + d.slice(6); if (d.length === 12 && d.startsWith("91")) return "+91 " + d.slice(2, 7) + " " + d.slice(7); if (d.length === 10) return d.slice(0, 5) + " " + d.slice(5); return p || ""; };
export const addMonths = (t, m) => { const d = new Date(t); d.setMonth(d.getMonth() + m); return d.getTime(); };
export const uid = (p = "") => p + Math.random().toString(36).slice(2, 10);
export const reduced = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
export const smooth = () => reduced() ? "auto" : "smooth";
export const hrs = m => m >= 60 ? `${Math.floor(m / 60)} hr${m % 60 ? " " + (m % 60) + " min" : ""}` : `${m || 0} min`;
export const totalMinutes = c => (c.lessons || []).reduce((a, l) => a + Number(l.dur || 0), 0);

export const ICON = {
  finger: '<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5l8.5 6 8.5-6"/>',
  home: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.2 4.2-6.5 8-6.5s7 2.3 8 6.5"/>',
  grid: '<rect x="3" y="3" width="7.5" height="9" rx="2"/><rect x="13.5" y="3" width="7.5" height="5.5" rx="2"/><rect x="13.5" y="11.5" width="7.5" height="9.5" rx="2"/><rect x="3" y="15" width="7.5" height="6" rx="2"/>',
  rupee: '<path d="M6 4h12M6 9h12M9 4c5 0 6.5 2 6.5 2.5S14 13 9 13H7.5L15 21"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 010 6.8M18.5 14.8c1.6.8 2.6 2.5 3 5.2"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z"/><path d="M4 20.5A2.5 2.5 0 016.5 18H20v3H6.5A2.5 2.5 0 014 20.5z"/>',
  tag: '<path d="M3 12V4a1 1 0 011-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.6"/>',
  chat: '<path d="M21 12a8 8 0 01-11.6 7.1L4 20.5l1.4-5A8 8 0 1121 12z"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 005.5 5.5L15.5 12l5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 012-2h8"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3"/>',
  lang: '<path d="M4 5h9M8.5 3v2M6 5c0 4 3 7 7 8M11 5c-1 4-4 7-7 8"/><path d="M13 21l4-9 4 9M14.5 18h5"/>',
  award: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  bell: '<path d="M6 16v-5a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  hat: '<path d="M7 17h10v4H7z"/><path d="M7 17v-3.6A4 4 0 015.6 6.2a4.5 4.5 0 018.4-1.9 4 4 0 014.4 9.1V17"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM21 14v.01M14 21h.01M17.5 21H21v-3.5"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  refresh: '<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
  star: '<path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" fill="currentColor" stroke="none"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
  note: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  mobile: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'
};
export const ic = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ""}</svg>`;

const AVATAR_COLOURS = ["#C2410C", "#3A2DB5", "#08745A", "#A0143C", "#7E33C9", "#1D4ED8"]; // all 4.5:1+ with white text
export function avatar(name) {
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const ini = name.split(/\s+/).map(w => w[0] || "").join("").slice(0, 2).toUpperCase();
  return `<span class="av" style="--av:${AVATAR_COLOURS[Math.abs(h) % AVATAR_COLOURS.length]}" aria-hidden="true">${esc(ini)}</span>`;
}
/* ---- course cover art: a colour theme + line drawing of the dish, drawn in code (no stock photos) ---- */
const DISH = {
  thali: '<circle cx="32" cy="32" r="24"/><circle cx="24" cy="26" r="7"/><circle cx="41" cy="25" r="5"/><circle cx="38" cy="41" r="7"/><path d="M19 39c2 3 5 4 8 3"/>',
  bowl: '<path d="M10 32h44a22 18 0 01-44 0z"/><rect x="21" y="21" width="9" height="9" rx="2"/><rect x="33" y="19" width="9" height="9" rx="2"/><path d="M25 14c-2-3 2-4 0-7M37 13c-2-3 2-4 0-7"/>',
  chaat: '<path d="M8 40h48l-6 9H14z"/><circle cx="22" cy="33" r="7"/><circle cx="36" cy="33" r="7"/><circle cx="29" cy="21" r="7"/><circle cx="46" cy="35" r="4.5"/>',
  noodles: '<path d="M10 34h44a22 18 0 01-44 0z"/><path d="M17 34c2-6 6-6 8 0s6 6 8 0 6-6 8 0"/><path d="M39 5l-8 27M50 8L37 32"/>',
  cake: '<path d="M12 52h40V35H12z"/><path d="M12 43c4 3 8 3 10 0s8-3 10 0 8 3 10 0 6-3 10 0"/><path d="M12 35c0-6 9-10 20-10s20 4 20 10"/><path d="M32 25v-8"/><path d="M32 13c-2.5-2.5 0-5 0-7 2.5 2.5 2.5 4.5 0 7z"/>',
  laddoo: '<circle cx="22" cy="44" r="9"/><circle cx="42" cy="44" r="9"/><circle cx="32" cy="28" r="9"/><path d="M7 54h50"/><path d="M28 25l2 2M35 30l1.5 1.5M18 41l2 2M39 41l2 2"/>',
  pot: '<path d="M12 28h40v16a10 10 0 01-10 10H22a10 10 0 01-10-10z"/><path d="M6 30h6M52 30h6M20 28c0-4 5-7 12-7s12 3 12 7"/><path d="M26 15c-2-3 2-4 0-7M38 15c-2-3 2-4 0-7"/>'
};
const THEMES = [
  [/rajasth|baati|marwar|thali/i, "thali", "#F2620F", "#C2310C", "Indian meals"],
  [/paneer|gravy|curry|punjabi/i, "bowl", "#E8A20C", "#B45309", "Indian meals"],
  [/street|chaat|snack/i, "chaat", "#14A06B", "#047857", "Snacks & street food"],
  [/chinese|noodle|hakka/i, "noodles", "#E23B4A", "#9F1239", "Snacks & street food"],
  [/cake|bak|bread|cookie/i, "cake", "#E0458F", "#9D174D", "Baking & sweets"],
  [/mithai|sweet|dessert|halwa/i, "laddoo", "#6D55F0", "#4338CA", "Baking & sweets"]
];
export const CATEGORIES = [["Indian meals", "thali"], ["Snacks & street food", "chaat"], ["Baking & sweets", "cake"], ["More courses", "pot"]];
export function courseTheme(c) {
  const key = `${c.id || ""} ${c.title || ""}`;
  const hit = THEMES.find(t => t[0].test(key));
  if (hit) return { dish: hit[1], c1: hit[2], c2: hit[3], cat: hit[4] };
  let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const t = THEMES[Math.abs(h) % THEMES.length];
  return { dish: "pot", c1: t[2], c2: t[3], cat: "More courses" };
}
export const dishSVG = (name, cls = "art-ic") => `<svg class="${cls}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DISH[name] || DISH.pot}</svg>`;
/** Course cover: the academy's own uploaded image, otherwise generated art. Old bundled stock photos are ignored. */
export function cover(c, cls = "") {
  if (c.cover && !c.cover.startsWith("/img/")) return `<img class="cover ${cls}" src="${esc(c.cover)}" alt="" loading="lazy" decoding="async">`;
  const t = courseTheme(c);
  return `<span class="cover art ${cls}" style="--c1:${t.c1};--c2:${t.c2}" aria-hidden="true">${dishSVG(t.dish)}<span class="art-hi">${esc(c.hi || c.title || "")}</span></span>`;
}
/** Logo: the uploaded image, or the wordmark. */
export const logoHTML = logo => `<img class="logo-img" src="${esc(logo || "/img/logo-mark.svg")}" alt="" width="44" height="44">`;

// ---- toast / modal ----
let toastT;
export function toast(msg, kind = "ok") {
  const t = document.getElementById("toast");
  t.innerHTML = ic(kind === "ok" ? "check" : "info") + `<span>${esc(msg)}</span>`;
  t.querySelector(".ic").style.color = kind === "ok" ? "#5EE0A0" : "#FF9A8A";
  t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), kind === "ok" ? 3800 : 7000);
}
export function copyText(text, label = "Copied") {
  try { navigator.clipboard.writeText(text).then(() => toast(label + " copied"), () => toast("Select and copy: " + text, "bad")); }
  catch (e) { toast("Select and copy: " + text, "bad"); }
}
/** Shows a dialog; resolves true/false. html may contain a <form>; extra controls are read by the caller. */
export function confirmBox({ title, body = "", ok = "Confirm", cancel = "Cancel", danger = false, html = "" }) {
  return new Promise(resolve => {
    const wrap = document.createElement("div");
    wrap.className = "modal";
    wrap.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="mdl-t"><h2 id="mdl-t">${esc(title)}</h2>${body ? `<p class="muted">${esc(body)}</p>` : ""}${html}
      <div class="modal-acts"><button class="btn btn-ghost" data-m="0">${esc(cancel)}</button><button class="btn ${danger ? "btn-bad" : "btn-primary"}" data-m="1">${esc(ok)}</button></div></div>`;
    const done = v => { const vals = {}; wrap.querySelectorAll("[name]").forEach(el => vals[el.name] = el.type === "checkbox" ? el.checked : el.value); wrap.remove(); resolve(v ? (Object.keys(vals).length ? vals : true) : false); };
    wrap.addEventListener("click", e => { const b = e.target.closest("[data-m]"); if (b) done(b.dataset.m === "1"); else if (e.target === wrap) done(false); });
    wrap.addEventListener("keydown", e => { if (e.key === "Escape") done(false); });
    document.body.appendChild(wrap);
    (wrap.querySelector("input,textarea,select") || wrap.querySelector('[data-m="1"]')).focus();
  });
}
export function showImage(src) {
  const wrap = document.createElement("div"); wrap.className = "modal";
  wrap.innerHTML = `<div class="modal-card" style="width:min(100%,760px)"><img src="${esc(src)}" alt="Payment screenshot" style="width:100%;border-radius:14px"><div class="modal-acts"><button class="btn btn-ghost">Close</button></div></div>`;
  wrap.addEventListener("click", e => { if (e.target === wrap || e.target.closest("button")) wrap.remove(); });
  document.body.appendChild(wrap);
}
/** Shrinks a photo before upload so pages stay fast on mobile data. */
export async function shrinkImage(file, max = 1400, quality = .82) {
  if (!file || !file.type.startsWith("image/") || file.type === "image/svg+xml" || file.type === "image/gif") return file;
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", quality));
  return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
}
export function downloadCSV(name, rows) {
  // Text that starts with = + - @ (or a tab / return) is opened by Excel as a formula, so a student could plant one in
  // their name. Such text gets a leading ' so it shows as plain text (OWASP "CSV injection"). Numbers are left as they are.
  const cell = v => { let s = String(v ?? ""); if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = rows.map(r => r.map(cell).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
export function qrSVG(text) {
  try { const q = qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
  catch (e) { return `<div style="display:grid;place-items:center;height:100%;text-align:center;font-size:.85rem;color:#555">QR code</div>`; }
}
/** Turns a YouTube / Vimeo / Google Drive / direct video link into something playable. */
export function videoSource(url) {
  if (!url) return null;
  let m;
  if ((m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/))) return { type: "iframe", src: `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&modestbranding=1&playsinline=1` };
  if ((m = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/))) return { type: "iframe", src: `https://player.vimeo.com/video/${m[1]}${m[2] ? "?h=" + m[2] : ""}` };
  if ((m = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/))) return { type: "iframe", src: `https://drive.google.com/file/d/${m[1]}/preview` };
  if (/^https:\/\//.test(url)) return { type: "video", src: url };
  return null;
}

/** Photo → small JPEG data URL (used when Firebase Storage isn't available on the free plan). */
export async function imageDataURL(file, max = 800, maxBytes = 180000) {
  const bmp = await createImageBitmap(file);
  let size = max, q = .78, out = "";
  for (let i = 0; i < 6; i++) {
    const scale = Math.min(1, size / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
    out = c.toDataURL("image/jpeg", q);
    if (out.length * .75 <= maxBytes) break;
    q = Math.max(.5, q - .1); size = Math.round(size * .85);
  }
  return out;
}
