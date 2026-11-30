// Shared helpers: formatting, icons, food illustrations, toast, modal, confetti, image resizing.
export const DAY = 864e5;
export const inr = n => "₹" + Number(n || 0).toLocaleString("en-IN");
export const fdate = t => t ? new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
export const fshort = t => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
export const ftime = t => new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const digits = s => String(s || "").replace(/\D/g, "");
export const prettyPhone = p => { const d = digits(p); if (d.length === 11 && d[0] === "0") return "0" + d.slice(1, 6) + " " + d.slice(6); if (d.length === 12 && d.startsWith("91")) return "+91 " + d.slice(2, 7) + " " + d.slice(7); if (d.length === 10) return d.slice(0, 5) + " " + d.slice(5); return p || ""; };
export const addMonths = (t, m) => { const d = new Date(t); d.setMonth(d.getMonth() + m); return d.getTime(); };
export const LIFETIME = 4102444800000;
export const uid = (p = "") => p + Math.random().toString(36).slice(2, 10);
export const reduced = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
export const smooth = () => reduced() ? "auto" : "smooth";
export const hrs = m => m >= 60 ? `${Math.floor(m / 60)} hr${m % 60 ? " " + (m % 60) + " min" : ""}` : `${m || 0} min`;

/* ---------- icons ---------- */
export const ICON = {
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
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
};
export const ic = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ""}</svg>`;

/* ---------- illustrations (drawn in a 200×200 box) ---------- */
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const f1 = n => n.toFixed(1);
function scatter(r, n, cx, cy, rad, colors, s0, s1) { let s = ""; for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad; s += `<circle cx="${f1(cx + Math.cos(a) * d)}" cy="${f1(cy + Math.sin(a) * d)}" r="${f1(s0 + r() * (s1 - s0))}" fill="${colors[i % colors.length]}"/>`; } return s; }
const shadow = (cx, cy, r) => `<ellipse cx="${cx}" cy="${cy + 6}" rx="${r}" ry="${r * .97}" fill="#000" opacity=".2"/>`;
const plateS = (cx, cy, r) => shadow(cx, cy, r) + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#gSteel)"/><circle cx="${cx}" cy="${cy}" r="${f1(r * .86)}" fill="url(#gSteelIn)"/>`;
const katori = (cx, cy, r, fill) => `<circle cx="${f1(cx)}" cy="${f1(cy + 2)}" r="${r}" fill="#000" opacity=".15"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${r}" fill="url(#gKatori)"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r * .8)}" fill="${fill}"/>`;
const shine = (cx, cy, rx, ry, o = .35) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="#fff" opacity="${o}"/>`;
function spiral(cx, cy, a, turns, rot = 0) { let d = ""; const steps = Math.round(turns * 36); for (let i = 0; i <= steps; i++) { const th = i / 36 * Math.PI * 2, r = 1.5 + a * th; d += (i ? "L" : "M") + f1(cx + Math.cos(th + rot) * r) + " " + f1(cy + Math.sin(th + rot) * r); } return d; }
function baati(r, x, y, rad) {
  let cr = "";
  for (let i = 0; i < 3; i++) { const a = r() * Math.PI * 2; cr += `<path d="M${f1(x + Math.cos(a) * rad * .15)} ${f1(y + Math.sin(a) * rad * .15)} L${f1(x + Math.cos(a + .35) * rad * .78)} ${f1(y + Math.sin(a + .35) * rad * .78)}" stroke="#6A3A16" stroke-width="1.8" stroke-linecap="round" opacity=".75"/>`; }
  return `<circle cx="${x}" cy="${y + 2}" r="${rad}" fill="#000" opacity=".18"/><circle cx="${x}" cy="${y}" r="${rad}" fill="url(#gBaati)"/>${cr}${shine(x - rad * .35, y - rad * .42, rad * .38, rad * .16, .45)}`;
}
const ART = {
  rajasthani() {
    const r = rng(11);
    return plateS(100, 100, 92) +
      katori(66, 70, 36, "#F0B429") + scatter(r, 16, 66, 70, 22, ["#B83218", "#3C8D2F", "#6B3E1F"], 1.3, 2.8) + shine(56, 59, 10, 4) +
      baati(r, 134, 82, 22) + baati(r, 146, 130, 20) + baati(r, 108, 140, 19) +
      scatter(r, 70, 58, 136, 21, ["#EDC273", "#D9A048", "#C98B34", "#F6D995"], 1.8, 3.6) +
      `<path d="M120 52 q6 -8 12 0" stroke="#2F8A2F" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  },
  paneer() {
    const r = rng(23);
    let cubes = "", bits = "";
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + r() * .4, d = 18 + r() * 30; const x = 100 + Math.cos(a) * d - 8, y = 100 + Math.sin(a) * d - 8, rot = r() * 90; cubes += `<g transform="rotate(${f1(rot)} ${f1(x + 8)} ${f1(y + 8)})"><rect x="${f1(x)}" y="${f1(y + 2)}" width="17" height="17" rx="3.5" fill="#000" opacity=".18"/><rect x="${f1(x)}" y="${f1(y)}" width="17" height="17" rx="3.5" fill="#FFF3D6"/><path d="M${f1(x + 3)} ${f1(y + 6)}h11M${f1(x + 3)} ${f1(y + 11)}h11" stroke="#C9772E" stroke-width="1.6" opacity=".55"/></g>`; }
    for (let i = 0; i < 9; i++) { const a = r() * Math.PI * 2, d = r() * 55, x = 100 + Math.cos(a) * d, y = 100 + Math.sin(a) * d; bits += `<rect x="${f1(x)}" y="${f1(y)}" width="9" height="5" rx="2" fill="#3F9A3A" transform="rotate(${f1(r() * 180)} ${f1(x)} ${f1(y)})"/>`; }
    return `<circle cx="20" cy="100" r="13" fill="none" stroke="#26262A" stroke-width="7"/><circle cx="180" cy="100" r="13" fill="none" stroke="#26262A" stroke-width="7"/>` + shadow(100, 100, 80) +
      `<circle cx="100" cy="100" r="80" fill="url(#gIron)"/><circle cx="100" cy="100" r="67" fill="url(#gGravy)"/>` +
      `<path d="${spiral(100, 100, 4.2, 2.6)}" stroke="#FFF4E2" stroke-width="3.2" fill="none" opacity=".9" stroke-linecap="round"/>` + bits + cubes +
      scatter(r, 14, 100, 100, 58, ["#2F8A2F", "#45A63D"], 1.6, 2.8) + shine(78, 72, 16, 6, .18);
  },
  street() {
    const r = rng(37);
    let puris = "";
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 - Math.PI / 2, x = 100 + Math.cos(a) * 54, y = 100 + Math.sin(a) * 54; puris += `<circle cx="${f1(x)}" cy="${f1(y + 3)}" r="19" fill="#000" opacity=".18"/><circle cx="${f1(x)}" cy="${f1(y)}" r="19" fill="url(#gPuri)"/><ellipse cx="${f1(x + 2)}" cy="${f1(y - 3)}" rx="7.5" ry="6" fill="#7A4A1C"/><ellipse cx="${f1(x + 2)}" cy="${f1(y - 2)}" rx="5" ry="3.5" fill="#B8812F"/>` + scatter(r, 4, x, y + 6, 9, ["#A86A26"], .8, 1.4); }
    return plateS(100, 100, 92) + puris + katori(100, 100, 27, "#7DBE4A") + scatter(r, 12, 100, 100, 16, ["#F2C14E", "#E0A42E"], 2, 3.2) + shine(92, 92, 7, 3);
  },
  chinese() {
    const r = rng(53);
    let nd = "", veg = "";
    for (let i = 0; i < 26; i++) { let x = 30 + r() * 140, y = 30 + r() * 140; let d = `M${f1(x)} ${f1(y)}`; const ang = r() * Math.PI * 2; for (let k = 0; k < 5; k++) { const nx = x + Math.cos(ang + Math.sin(k * 1.7) * .9) * 18, ny = y + Math.sin(ang + Math.sin(k * 1.7) * .9) * 18; d += ` Q${f1(x + (r() - .5) * 26)} ${f1(y + (r() - .5) * 26)} ${f1(nx)} ${f1(ny)}`; x = nx; y = ny; } nd += `<path d="${d}" stroke="#C99A4E" stroke-width="6.5" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#EBC983" stroke-width="4.2" fill="none" stroke-linecap="round"/>`; }
    const cols = ["#F07A1A", "#3E9B37", "#D7263D", "#BFD98A"];
    for (let i = 0; i < 18; i++) { const x = 45 + r() * 110, y = 45 + r() * 110; veg += `<rect x="${f1(x)}" y="${f1(y)}" width="14" height="4.5" rx="2" fill="${cols[i % 4]}" transform="rotate(${f1(r() * 180)} ${f1(x + 7)} ${f1(y + 2)})"/>`; }
    return shadow(100, 100, 90) + `<circle cx="100" cy="100" r="90" fill="url(#gBowl)"/><circle cx="100" cy="100" r="83" fill="none" stroke="#2F6DB5" stroke-width="3"/><circle cx="100" cy="100" r="78" fill="none" stroke="#2F6DB5" stroke-width="1.2" stroke-dasharray="3 5"/><circle cx="100" cy="100" r="70" fill="#E7D6B4"/>` +
      `<g clip-path="url(#cBowl)">${nd}${veg}</g>` +
      `<g transform="rotate(32 150 60)"><rect x="140" y="-14" width="8" height="150" rx="4" fill="#8B5A2B"/><rect x="154" y="-10" width="8" height="150" rx="4" fill="#A26C35"/></g>`;
  },
  baking() {
    const r = rng(71);
    let ros = "", berries = "", drip = "";
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, x = 100 + Math.cos(a) * 62, y = 100 + Math.sin(a) * 62; ros += `<circle cx="${f1(x)}" cy="${f1(y)}" r="8.5" fill="#FCE3EA"/><path d="${spiral(x, y, .9, 1.4, a)}" stroke="#EFA7BD" stroke-width="1.6" fill="none"/>`; }
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; drip += `<circle cx="${f1(100 + Math.cos(a) * 74)}" cy="${f1(100 + Math.sin(a) * 74)}" r="${f1(3 + r() * 3)}" fill="#3B1B0D"/>`; }
    [[92, 92], [110, 90], [100, 108], [86, 108], [114, 108]].forEach(([x, y]) => { berries += `<circle cx="${x}" cy="${y + 2}" r="8" fill="#000" opacity=".2"/><circle cx="${x}" cy="${y}" r="8" fill="#D62839"/>${shine(x - 2.5, y - 3, 2.6, 1.6, .6)}<path d="M${x} ${y - 8} q3 -6 7 -7" stroke="#2F7D32" stroke-width="1.8" fill="none" stroke-linecap="round"/>`; });
    return shadow(100, 100, 94) + `<circle cx="100" cy="100" r="94" fill="#F4EBDD"/><circle cx="100" cy="100" r="94" fill="none" stroke="#D9B26A" stroke-width="3"/>` + drip +
      `<circle cx="100" cy="100" r="74" fill="url(#gChoco)"/>` + ros + scatter(r, 22, 100, 100, 40, ["#5A2E17", "#A0673F", "#F3E2C6"], 1, 2.2) + berries;
  },
  mithai() {
    const r = rng(89);
    const jal = (x, y, rot) => { const d = spiral(x, y, 2.6, 2.1, rot); return `<path d="${d}" stroke="#000" stroke-opacity=".18" stroke-width="10" fill="none" stroke-linecap="round" transform="translate(0 2)"/><path d="${d}" stroke="#C96A00" stroke-width="9.5" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#F7A21B" stroke-width="6" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#FFE19A" stroke-width="1.4" fill="none" opacity=".75"/>`; };
    let katli = "";
    [[128, 128], [152, 116], [140, 150], [116, 156]].forEach(([x, y], i) => { katli += `<g transform="rotate(${i * 9 - 10} ${x} ${y})"><path d="M${x} ${y - 13} L${x + 20} ${y} L${x} ${y + 13} L${x - 20} ${y} Z" fill="#000" opacity=".15" transform="translate(0 2)"/><path d="M${x} ${y - 13} L${x + 20} ${y} L${x} ${y + 13} L${x - 20} ${y} Z" fill="#F3E2C2"/><path d="M${x} ${y - 9} L${x + 14} ${y} L${x} ${y + 9} L${x - 14} ${y} Z" fill="#E3E7EB" opacity=".9"/></g>`; });
    return plateS(100, 100, 92) + jal(70, 72, 0) + jal(118, 64, 1.4) + jal(66, 124, 2.6) + katli + scatter(r, 10, 125, 135, 30, ["#7CB342", "#9CCC65"], 1.2, 2);
  },
  thali() {
    const r = rng(101), k = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 - Math.PI / 2; k.push([100 + Math.cos(a) * 56, 100 + Math.sin(a) * 56]); }
    let s = plateS(100, 100, 94);
    s += katori(k[0][0], k[0][1], 23, "#F0B429") + scatter(r, 9, k[0][0], k[0][1], 13, ["#B83218", "#3C8D2F", "#6B3E1F"], 1, 2.2);
    s += katori(k[1][0], k[1][1], 23, "#D9481F"); for (let i = 0; i < 3; i++) s += `<rect x="${f1(k[1][0] - 9 + i * 6)}" y="${f1(k[1][1] - 6 + (i % 2) * 7)}" width="7" height="7" rx="1.6" fill="#FFF1D0"/>`;
    s += katori(k[2][0], k[2][1], 23, "#F6F1E6") + scatter(r, 12, k[2][0], k[2][1], 13, ["#3C8D2F", "#C0392B"], .8, 1.6);
    s += katori(k[3][0], k[3][1], 23, "#D98A2B") + `<circle cx="${f1(k[3][0] - 6)}" cy="${f1(k[3][1])}" r="7.5" fill="url(#gJamun)"/><circle cx="${f1(k[3][0] + 7)}" cy="${f1(k[3][1] + 2)}" r="7.5" fill="url(#gJamun)"/>` + shine(k[3][0] - 8, k[3][1] - 3, 2.6, 1.4, .5);
    s += katori(k[4][0], k[4][1], 23, "#FAF7EF"); for (let i = 0; i < 14; i++) { const x = k[4][0] + (r() - .5) * 24, y = k[4][1] + (r() - .5) * 24; s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="2.6" ry="1" fill="#E2D9C2" transform="rotate(${f1(r() * 180)} ${f1(x)} ${f1(y)})"/>`; }
    s += katori(k[5][0], k[5][1], 23, "#E9F2D8") + `<circle cx="${f1(k[5][0] - 5)}" cy="${f1(k[5][1] - 4)}" r="6" fill="#E2412F"/><circle cx="${f1(k[5][0] + 6)}" cy="${f1(k[5][1] + 3)}" r="6" fill="#9BC46A"/><circle cx="${f1(k[5][0] - 3)}" cy="${f1(k[5][1] + 7)}" r="5.5" fill="none" stroke="#C979A8" stroke-width="1.6"/>`;
    s += `<circle cx="100" cy="102" r="25" fill="#000" opacity=".15"/><circle cx="102" cy="98" r="25" fill="url(#gRoti)"/><circle cx="98" cy="101" r="25" fill="url(#gRoti)"/>` + scatter(r, 9, 98, 101, 18, ["#A9722F"], 1.2, 2.2) + shine(90, 92, 9, 4, .3);
    return s;
  }
};
const ARTCACHE = {};
export const artInner = key => ARTCACHE[key] || (ARTCACHE[key] = (ART[key] || ART.thali)());
export const art = (key, cls = "art") => `<svg viewBox="0 0 200 200" class="${cls}" aria-hidden="true">${artInner(key)}</svg>`;
export const SPICE = {
  chilli: `<svg viewBox="0 0 90 44"><path d="M8 30 C 22 10, 54 4, 76 12 C 64 15, 38 25, 14 40 Z" fill="#D7261E"/><path d="M74 12 C 78 7, 83 8, 86 4" stroke="#2F7D32" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M22 24 C 36 15, 50 12, 64 13" stroke="#fff" stroke-opacity=".4" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`,
  anise: `<svg viewBox="0 0 60 60">${Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${i * 45} 30 30)"><ellipse cx="30" cy="15" rx="6" ry="13" fill="#7B3A1A"/><ellipse cx="30" cy="13" rx="2.4" ry="4.4" fill="#D08A45"/></g>`).join("")}<circle cx="30" cy="30" r="5" fill="#5A2810"/></svg>`,
  elaichi: `<svg viewBox="0 0 64 36"><ellipse cx="32" cy="18" rx="28" ry="13" fill="#8DB255"/><path d="M8 18 Q32 8 56 18 M8 18 Q32 28 56 18" stroke="#6E9440" stroke-width="2" fill="none"/><path d="M58 18 l5 -2" stroke="#6E9440" stroke-width="3" stroke-linecap="round"/></svg>`,
  leaf: `<svg viewBox="0 0 70 40"><path d="M4 20 C 20 0, 50 0, 66 20 C 50 40, 20 40, 4 20 Z" fill="#5B8C2A"/><path d="M6 20 H 64" stroke="#3F6A1A" stroke-width="2"/></svg>`
};
export const flowerSVG = `<svg class="flower" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#FF9F1C"/><circle cx="12" cy="12" r="10" fill="none" stroke="#E07B00" stroke-width="3" stroke-dasharray="2.4 1.8"/><circle cx="12" cy="12" r="4.5" fill="#E07B00" opacity=".7"/></svg>`;
function toranSVG() {
  const W = 1440, sw = 160, H = 86; let s = "";
  const fl = (x, y, v) => { const c = [["#FF9F1C", "#E07B00"], ["#FFC233", "#DC9400"], ["#FF7A1A", "#CC5400"]][v % 3]; return `<circle cx="${f1(x)}" cy="${f1(y)}" r="9.5" fill="${c[0]}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="9.5" fill="none" stroke="${c[1]}" stroke-width="3" stroke-dasharray="2.3 1.8"/><circle cx="${f1(x)}" cy="${f1(y)}" r="4" fill="${c[1]}" opacity=".6"/>`; };
  for (let x0 = 0, k = 0; x0 < W; x0 += sw, k++) {
    const x1 = x0 + sw, cx = (x0 + x1) / 2, cy = 72;
    s += `<path d="M${x0} 2 Q${cx} ${cy} ${x1} 2" fill="none" stroke="#7A4A12" stroke-width="1.5" opacity=".5"/>`;
    for (let t = .06, i = 0; t < .97; t += .068, i++) { const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, y = (1 - t) * (1 - t) * 2 + 2 * (1 - t) * t * cy + t * t * 2; s += fl(x, y, i + k); }
    s += `<g class="sway" style="animation-delay:${-k * .7}s"><path d="M${x1} 2 V 46" stroke="#7A4A12" stroke-width="1.5" opacity=".5"/>${fl(x1, 14, k)}${fl(x1, 32, k + 1)}<path d="M${x1} 42 C ${x1 + 7} 50, ${x1 + 6} 66, ${x1} 76 C ${x1 - 6} 66, ${x1 - 7} 50, ${x1} 42 Z" fill="#3E8E2F"/><path d="M${x1} 44 V74" stroke="#2C6B20" stroke-width="1.2"/></g>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${s}</svg>`;
}
export const TORAN = toranSVG();
export function archSVG() {
  const outer = "M24 510 V222 C24 132 120 80 200 28 C280 80 376 132 376 222 V510 Z";
  return `<svg viewBox="0 0 400 520" class="arch-svg" aria-hidden="true">
    <defs><pattern id="pBand" width="26" height="26" patternUnits="userSpaceOnUse"><g fill="#fff" opacity=".3"><circle cx="11" cy="13" r="1.7"/><circle cx="15" cy="13" r="1.7"/><circle cx="13" cy="11" r="1.7"/><circle cx="13" cy="15" r="1.7"/></g><g fill="#FFC93C" opacity=".55"><circle cx="0" cy="0" r="1.6"/><circle cx="26" cy="0" r="1.6"/><circle cx="0" cy="26" r="1.6"/><circle cx="26" cy="26" r="1.6"/></g></pattern></defs>
    <path d="${outer}" style="fill:var(--rani)"/><path d="${outer}" fill="url(#pBand)"/>
    <path d="M46 500 V226 C46 148 128 102 200 54 C272 102 354 148 354 226 V500" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.4" stroke-dasharray="1 9" stroke-linecap="round"/>
    <path d="${outer}" fill="none" style="stroke:var(--genda)" stroke-width="12" stroke-linejoin="round"/>
    <path d="M200 0 V18" style="stroke:var(--genda)" stroke-width="4" stroke-linecap="round"/><circle cx="200" cy="22" r="9" style="fill:var(--genda)"/>
    <g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path class="steam" d="M165 200 c-12 -16 12 -26 0 -42 c-10 -14 8 -22 0 -34"/><path class="steam s2" d="M200 190 c-12 -16 12 -26 0 -42 c-10 -14 8 -22 0 -34"/><path class="steam s3" d="M235 200 c-12 -16 12 -26 0 -42 c-10 -14 8 -22 0 -34"/></g>
    <g class="spin"><svg x="36" y="186" width="328" height="328" viewBox="0 0 200 200">${artInner("thali")}</svg></g>
  </svg>`;
}
function burstClip(n = 22) { const pts = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? 42 : 50; pts.push(`${f1(50 + Math.cos(a) * r)}% ${f1(50 + Math.sin(a) * r)}%`); } return `polygon(${pts.join(",")})`; }
export const BURST = burstClip();
const AVC = ["#C2185B", "#B35C00", "#1F7A4D", "#0E7C7E", "#6D44A8", "#C2451E"];
export function avatar(name) { let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) | 0; const ini = name.split(/\s+/).map(w => w[0] || "").join("").slice(0, 2).toUpperCase(); return `<span class="av" style="--av:${AVC[Math.abs(h) % AVC.length]}">${esc(ini)}</span>`; }

export const brandMark = `<svg viewBox="0 0 44 44" aria-hidden="true"><rect width="44" height="44" rx="14" style="fill:var(--rani)"/><g fill="#fff"><circle cx="15.5" cy="19" r="6"/><circle cx="22" cy="15" r="7"/><circle cx="28.5" cy="19" r="6"/><rect x="14" y="19" width="16" height="8" rx="2"/><rect x="14" y="28.5" width="16" height="5" rx="1.6"/></g><circle cx="36" cy="8" r="6" fill="#FF9F1C"/><circle cx="36" cy="8" r="6" fill="none" stroke="#E07B00" stroke-width="2" stroke-dasharray="1.6 1.3"/></svg>`;
export function confetti(n = 150) {
  if (reduced()) return;
  const c = document.createElement("canvas"); c.className = "confetti"; document.body.appendChild(c);
  const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1); c.width = W * dpr; c.height = H * dpr;
  const x = c.getContext("2d"); x.scale(dpr, dpr);
  const cols = ["#D81B60", "#FF9F1C", "#FFC93C", "#1F8454", "#7A4DB5", "#0F8B8D", "#FF4F8E"];
  const P = Array.from({ length: n }, () => ({ x: W / 2 + (Math.random() - .5) * W * .25, y: H * .42, vx: (Math.random() - .5) * 16, vy: -Math.random() * 15 - 5, r: Math.random() * 6, vr: (Math.random() - .5) * .35, w: 6 + Math.random() * 6, h: 9 + Math.random() * 8, c: cols[(Math.random() * cols.length) | 0], round: Math.random() < .3 }));
  const t0 = performance.now(); let last = t0;
  (function f(t) { const dt = Math.min(34, Math.max(0, t - last)) / 16.7; last = t; x.clearRect(0, 0, W, H);
    P.forEach(p => { p.vy += .38 * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; if (p.round) { x.beginPath(); x.arc(0, 0, p.w / 2, 0, 7); x.fill(); } else x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2))); x.restore(); });
    if (t - t0 < 2600) requestAnimationFrame(f); else c.remove(); })(t0);
}


// ---- toast / modal ----
let toastT;
export function toast(msg, kind = "ok") {
  const t = document.getElementById("toast");
  t.innerHTML = ic(kind === "ok" ? "check" : "info") + `<span>${esc(msg)}</span>`;
  t.querySelector(".ic").style.background = kind === "ok" ? "" : "var(--lal)";
  t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 3800);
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
export function downloadCSV(name, rows) {
  const csv = rows.map(r => r.map(v => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(",")).join("\n");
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

// ---- new design helpers ----
export const PALETTE = ["#1E5A3A", "#D93A25", "#C77700", "#2D6A73", "#7A3E65", "#3B4A41", "#9C4221", "#4D6B2F"];
const OLD = { "#F2A900": "#C77700", "#E4572E": "#D93A25", "#3FA34D": "#1E5A3A", "#0F8B8D": "#2D6A73", "#EF8FB0": "#7A3E65", "#7A4DB5": "#3B4A41", "#E07A5F": "#9C4221", "#3D9970": "#4D6B2F", "#C2185B": "#7A3E65", "#2E86AB": "#2D6A73" };
export const courseColor = c => OLD[c?.tile] || c?.tile || PALETTE[0];
/** Typographic course cover (or the uploaded photo). */
export const cover = (c, cls = "", tags = "") => `<div class="cover ${cls}" style="--c:${esc(courseColor(c))}">${c.cover ? `<img src="${esc(c.cover)}" alt="" loading="lazy">` : ""}${tags}<span class="cv-hi"><span class="cv-en">${esc(c.title || "")}</span>${esc(c.hi || c.title || "")}</span></div>`;
export const markHTML = (logo, cls = "") => logo ? `<img class="logo" src="${esc(logo)}" alt="">` : `<span class="mark ${cls}" aria-hidden="true">श्री</span>`;
