// App state, live Firestore listeners and every write the website makes.
import { auth, db, storage, A, F, ST, call } from "./fb.js";
import { addMonths, LIFETIME, uid as rid, digits, imageDataURL, shrinkImage } from "./ui.js";

const { doc, collection, query, where, orderBy, limit, onSnapshot, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, getDocs } = F;

export const ADMIN_DOMAIN = "admin.shrikarniacademy.in";
export const DEFAULT_SETTINGS = {
  name: "Shri Karni Chef Academy", hi: "श्री करणी शेफ एकेडमी", tagline: "Cooking classes in Hindi",
  headline: "Learn restaurant-style cooking at home, in Hindi",
  hiLine: "होटल जैसा स्वाद, अपनी रसोई में।",
  heroText: "Step-by-step video cooking classes with a recipe card under every lesson. Watch a free lesson first, then join a plan to open every course.",
  about: "Shri Karni Chef Academy teaches practical Indian cooking in Hindi, from everyday Rajasthani dishes to restaurant-style gravies, street food, baking and sweets. Every class is recorded, so you can learn at your own pace and cook along in your own kitchen.",
  phone: "08949655094", whatsapp: "918949655094", email: "", address: "", mapLink: "", timings: "Mon to Sat, 10 am to 6 pm",
  upi: "8949655094@ybl", payee: "SHRI KARNI CHEF ACADEMY", announcement: "",
  chef: { name: "", title: "", years: "", bio: "", photo: "" },
  gallery: [],
  faqs: [
    { q: "Which language are the classes in?", a: "All classes are taught in Hindi. Ingredient names are given in Hindi and English on the recipe cards." },
    { q: "Can I try a class before paying?", a: "Yes. Each course has at least one free demo lesson that anyone can watch without an account." },
    { q: "How many times can I watch a lesson?", a: "As many times as you like while your plan is active." },
    { q: "How do I pay?", a: "Scan the academy's UPI QR code at checkout and enter the UPI reference number, or pay online where that option is shown. Your classes open as soon as the payment is confirmed." },
    { q: "I am a complete beginner. Is that all right?", a: "Yes. Every course starts with the basics, such as spice blends, measurements and base gravies, before moving on to full dishes." },
    { q: "Do I get a certificate?", a: "Yes. When you finish every lesson of a course, you can download a certificate from your dashboard." }
  ],
  socials: { instagram: "", youtube: "", facebook: "" },
  certificates: true
};

export const S = {
  ready: false, settings: { ...DEFAULT_SETTINGS }, plans: [], courses: [], reviews: [],
  user: null, isAdmin: false, isOwner: false, profile: null, access: null, progress: null,
  notes: { mine: [], all: [] }, myPayments: [], gateway: null, content: {},
  adm: { payments: [], users: [], access: {}, progress: {}, enquiries: [], staff: [], notifications: [] }
};
let notify = () => {};
let pending = false;
export const onChange = fn => { notify = fn; };
const changed = () => { if (pending) return; pending = true; queueMicrotask(() => { pending = false; notify(); }); };
const list = snap => snap.docs.map(d => ({ id: d.id, ...d.data() }));
const byOrder = (a, b) => (a.order ?? 999) - (b.order ?? 999) || (a.createdAt || 0) - (b.createdAt || 0);
const warn = e => console.warn("[listener]", e.code || e.message);

/* ---------- public listeners ---------- */
let courseUnsub = null;
function watchCourses() {
  courseUnsub?.();
  const q = S.isAdmin ? collection(db, "courses") : query(collection(db, "courses"), where("published", "==", true));
  courseUnsub = onSnapshot(q, s => { S.courses = list(s).sort(byOrder); changed(); }, warn);
}
onSnapshot(doc(db, "settings", "site"), s => {
  const d = s.data() || {};
  S.settings = { ...DEFAULT_SETTINGS, ...d, chef: { ...DEFAULT_SETTINGS.chef, ...(d.chef || {}) }, socials: { ...DEFAULT_SETTINGS.socials, ...(d.socials || {}) } };
  changed();
}, warn);
onSnapshot(collection(db, "plans"), s => { S.plans = list(s).sort(byOrder); changed(); }, warn);
onSnapshot(collection(db, "reviews"), s => { S.reviews = list(s).sort(byOrder); changed(); }, warn);
watchCourses();

/* ---------- signed-in listeners ---------- */
let userUnsubs = [];
const stopUser = () => { userUnsubs.forEach(u => u()); userUnsubs = []; };
A.onAuthStateChanged(auth, async user => {
  stopUser();
  S.user = user; S.profile = null; S.access = null; S.progress = null; S.myPayments = []; S.notes = { mine: [], all: [] }; S.content = {};
  S.adm = { payments: [], users: [], access: {}, progress: {}, enquiries: [], staff: [], notifications: [] };
  const wasAdmin = S.isAdmin;
  S.isAdmin = false; S.isOwner = false;
  if (user) {
    const tok = await user.getIdTokenResult().catch(() => null);
    S.isAdmin = !!tok?.claims?.admin; S.isOwner = !!tok?.claims?.owner;
    const u = user.uid;
    userUnsubs.push(
      onSnapshot(doc(db, "users", u), s => { S.profile = s.exists() ? s.data() : null; changed(); }, warn),
      onSnapshot(doc(db, "access", u), s => { S.access = s.exists() ? s.data() : {}; S.content = {}; changed(); }, warn),
      onSnapshot(doc(db, "progress", u), s => { S.progress = s.exists() ? s.data() : {}; changed(); }, warn),
      onSnapshot(query(collection(db, "payments"), where("uid", "==", u), orderBy("createdAt", "desc")), s => { S.myPayments = list(s); changed(); }, warn),
      onSnapshot(query(collection(db, "notifications"), where("to", "==", u), orderBy("createdAt", "desc"), limit(30)), s => { S.notes.mine = list(s); changed(); }, warn),
      onSnapshot(query(collection(db, "notifications"), where("to", "==", "all"), orderBy("createdAt", "desc"), limit(30)), s => { S.notes.all = list(s); changed(); }, warn)
    );
    if (S.isAdmin) {
      let firstPay = true;
      userUnsubs.push(
        onSnapshot(query(collection(db, "payments"), orderBy("createdAt", "desc"), limit(2000)), s => {
          if (!firstPay) s.docChanges().forEach(c => { if (c.type === "added" && c.doc.data().status === "pending") adminAlert(c.doc.data()); });
          firstPay = false; S.adm.payments = list(s); changed();
        }, warn),
        onSnapshot(collection(db, "users"), s => { S.adm.users = list(s).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); changed(); }, warn),
        onSnapshot(collection(db, "access"), s => { S.adm.access = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); changed(); }, warn),
        onSnapshot(collection(db, "progress"), s => { S.adm.progress = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); changed(); }, warn),
        onSnapshot(query(collection(db, "enquiries"), orderBy("createdAt", "desc"), limit(500)), s => { S.adm.enquiries = list(s); changed(); }, warn),
        onSnapshot(collection(db, "staff"), s => { S.adm.staff = list(s); changed(); }, warn),
        onSnapshot(query(collection(db, "notifications"), orderBy("createdAt", "desc"), limit(100)), s => { S.adm.notifications = list(s); changed(); }, warn)
      );
    }
  }
  if (wasAdmin !== S.isAdmin) watchCourses();
  S.ready = true;
  changed();
});

function adminAlert(p) {
  try {
    if ("Notification" in window && Notification.permission === "granted") new Notification("New UPI payment", { body: `${p.name || "A student"} paid ₹${p.amount} for ${p.itemName}`, icon: "/icon.svg" });
  } catch (e) {}
}

/* ---------- access helpers (mirror the security rules) ---------- */
export function accessOf(acc) {
  const now = Date.now(); acc = acc || {};
  return {
    blocked: !!acc.blocked,
    allUntil: acc.allUntil > now ? acc.allUntil : 0,
    courses: Object.fromEntries(Object.entries(acc.courses || {}).filter(([, t]) => t > now))
  };
}
export function canOpenCourse(course, acc = S.access) {
  if (!course) return false;
  if (S.isAdmin || course.isFree) return true;
  const a = accessOf(acc);
  return !a.blocked && (!!a.allUntil || !!a.courses[course.id]);
}
export const canOpenLesson = (course, lesson) => !!lesson && (lesson.free || canOpenCourse(course));
export const doneMap = (cid, prog = S.progress) => (prog?.done || {})[cid] || {};
export function courseProgress(course, prog = S.progress) {
  const d = doneMap(course.id, prog); const n = course.lessons.filter(l => d[l.id]).length;
  return { n, total: course.lessons.length, pct: course.lessons.length ? Math.round(n / course.lessons.length * 100) : 0 };
}
/** Applies what a payment unlocks on top of current access. Same logic as the Cloud Function. */
export function applyGrant(acc, kind, itemId, months, now = Date.now()) {
  const out = { allUntil: acc?.allUntil || 0, courses: { ...(acc?.courses || {}) }, blocked: !!acc?.blocked, updatedAt: now };
  if (kind === "plan") out.allUntil = addMonths(Math.max(now, out.allUntil), months || 1);
  else out.courses[itemId] = months ? addMonths(Math.max(now, out.courses[itemId] || 0), months) : LIFETIME;
  return out;
}

/* ---------- lesson content (video + recipe) ---------- */
export const contentId = (cid, lid) => `${cid}__${lid}`;
export async function loadContent(cid, lid) {
  const key = contentId(cid, lid);
  if (S.content[key] !== undefined) return S.content[key];
  try { const s = await getDoc(doc(db, "lessonContent", key)); S.content[key] = s.exists() ? s.data() : {}; }
  catch (e) { S.content[key] = e.code === "permission-denied" ? { locked: true } : { error: true }; }
  return S.content[key];
}

/* ---------- auth ---------- */
const friendly = e => ({
  "auth/invalid-credential": "Wrong email/mobile or password.", "auth/wrong-password": "Wrong password.", "auth/user-not-found": "No account with that email.",
  "auth/email-already-in-use": "An account with this email already exists. Log in instead.", "auth/weak-password": "Use at least 6 characters for the password.",
  "auth/invalid-email": "That email address doesn't look right.", "auth/too-many-requests": "Too many tries. Wait a minute and try again.",
  "auth/popup-closed-by-user": "Google sign-in was closed.", "auth/operation-not-allowed": "This sign-in method is not switched on yet.",
  "auth/network-request-failed": "No internet connection. Please try again.", "permission-denied": "You don't have permission to do that.",
  USER_CANCELED: "The fingerprint check was cancelled or timed out. Please try again.", ALREADY_REGISTERED: "Fingerprint login is already on for this device.",
  SENSOR_UNAVAILABLE: "This device has no fingerprint or face unlock that the browser can use.", BIOMETRIC_NOT_CONFIGURED: "Set up a fingerprint or screen lock in your phone's settings first.",
  INSECURE_CONTEXT: "Fingerprint login works only on the academy's own website address.", UNSUPPORTED_ENVIRONMENT: "This browser does not support fingerprint login. Try Chrome or Safari.",
  NETWORK_ERROR: "Could not reach the login server. Check your internet and try again."
}[e.code] || e.message?.replace(/^Firebase: /, "") || "Something went wrong.");
export { friendly };

export async function register({ name, phone, email, city, password }) {
  const cred = await A.createUserWithEmailAndPassword(auth, email.trim(), password);
  await A.updateProfile(cred.user, { displayName: name.trim() }).catch(() => {});
  await setDoc(doc(db, "users", cred.user.uid), { name: name.trim(), phone: digits(phone), email: email.trim().toLowerCase(), city: (city || "").trim(), createdAt: Date.now(), seenAt: 0 });
  return cred.user;
}
export const login = (email, password) => A.signInWithEmailAndPassword(auth, email.trim(), password);
export async function adminLogin(username, password) {
  const email = username.includes("@") ? username.trim() : `${username.trim().toLowerCase()}@${ADMIN_DOMAIN}`;
  const cred = await A.signInWithEmailAndPassword(auth, email, password.replace(/\s/g, ""));
  const tok = await cred.user.getIdTokenResult(true);
  if (!tok.claims.admin) { await A.signOut(auth); throw Object.assign(new Error("This account is not an admin."), { code: "not-admin" }); }
  return cred.user;
}
export async function googleLogin() {
  const cred = await A.signInWithPopup(auth, new A.GoogleAuthProvider());
  const ref = doc(db, "users", cred.user.uid);
  if (!(await getDoc(ref)).exists()) await setDoc(ref, { name: cred.user.displayName || "Student", phone: "", email: (cred.user.email || "").toLowerCase(), city: "", createdAt: Date.now(), seenAt: 0 });
  return cred.user;
}
export const resetPassword = email => A.sendPasswordResetEmail(auth, email.trim());
export const logout = () => A.signOut(auth);
export async function changePassword(current, next) {
  const u = auth.currentUser;
  const clean = v => S.isAdmin ? v.replace(/\s/g, "") : v; // admin passwords ignore spaces
  await A.reauthenticateWithCredential(u, A.EmailAuthProvider.credential(u.email, clean(current)));
  await A.updatePassword(u, clean(next));
}
/* ---------- email OTP (served by the Cloudflare Worker in otp-worker/) ---------- */
const otpBase = () => (S.settings.otpUrl || "").replace(/\/+$/, "");
export const otpEnabled = () => !!otpBase() && S.settings.otpOn !== false;
/** True for a signed-in email/password student whose email isn't verified yet, when OTP is switched on. */
export function needsEmailOtp() {
  const u = auth.currentUser;
  return !!u && !S.isAdmin && otpEnabled() && !u.emailVerified && u.providerData.some(p => p.providerId === "password");
}
async function otpCall(path, body) {
  const token = await auth.currentUser.getIdToken();
  let r;
  try { r = await fetch(otpBase() + path, { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" }, body: JSON.stringify(body || {}) }); }
  catch (e) { throw Object.assign(new Error("Could not reach the verification server. Check your internet and try again."), { code: "otp/network" }); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.message || "Something went wrong. Please try again."), { code: "otp/" + (j.error || r.status), wait: j.wait, triesLeft: j.triesLeft });
  if (j.verified) await refreshVerified();
  return j;
}
async function refreshVerified() {
  const u = auth.currentUser;
  await u.reload(); await u.getIdToken(true);
  await updateDoc(doc(db, "users", u.uid), { emailVerified: true }).catch(() => {});
  changed();
}
export const sendEmailOtp = () => otpCall("/send");
export const verifyEmailOtp = code => otpCall("/verify", { code });
/* ---------- fingerprint / face login (ez-fingerprint + the same Cloudflare Worker) ---------- */
const fpUrl = () => otpBase() + "/fingerprint";
let fpLib = null;
const fpLoad = () => fpLib || (fpLib = import("./vendor/ez-fingerprint.js"));
const FP_EMAIL = "skca-fp-email"; // remembered on this device only, to show the fingerprint button with the email filled in
export const fingerprintEmail = () => { try { return localStorage.getItem(FP_EMAIL) || ""; } catch (e) { return ""; } };
const rememberFp = email => { try { email ? localStorage.setItem(FP_EMAIL, email) : localStorage.removeItem(FP_EMAIL); } catch (e) {} };
export const fingerprintReady = () => !!otpBase() && S.settings.fingerprintOn !== false;
/** True when the site has fingerprint login and this device has a fingerprint / face / PIN unlock the browser can use. */
export async function fingerprintAvailable() {
  if (!fingerprintReady()) return false;
  try { return await (await fpLoad()).isFingerprintAvailable(); } catch (e) { return false; }
}
export async function turnOnFingerprint() {
  const lib = await fpLoad(), u = auth.currentUser;
  const r = await lib.registerFingerprint(u.email.toLowerCase(), { endpointUrl: fpUrl(), headers: { authorization: "Bearer " + await u.getIdToken() }, credentials: "omit" });
  rememberFp(u.email.toLowerCase());
  return r;
}
export async function fingerprintLogin(email) {
  const lib = await fpLoad();
  const r = await lib.loginWithFingerprint(email.trim().toLowerCase(), { endpointUrl: fpUrl(), credentials: "omit" });
  await A.signInWithCustomToken(auth, r.token);
  rememberFp(email.trim().toLowerCase());
  return auth.currentUser;
}
async function fpCall(path) {
  const r = await fetch(fpUrl() + path, { method: "POST", headers: { authorization: "Bearer " + await auth.currentUser.getIdToken(), "content-type": "application/json" }, body: "{}" });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || "Something went wrong. Please try again."), { code: j.code });
  return j;
}
export const fingerprintDevices = async () => (await fpCall("/status")).devices || [];
export async function turnOffFingerprint() { await fpCall("/remove"); rememberFp(""); }

export const saveProfile = p => setDoc(doc(db, "users", S.user.uid), { name: p.name.trim(), phone: digits(p.phone), city: (p.city || "").trim() }, { merge: true });
export const markSeen = () => S.user && S.profile && updateDoc(doc(db, "users", S.user.uid), { seenAt: Date.now() }).catch(() => {});

/* ---------- student actions ---------- */
export async function markDone(cid, lid) {
  await setDoc(doc(db, "progress", S.user.uid), { done: { [cid]: { [lid]: Date.now() } }, last: { cid, lid, at: Date.now() } }, { merge: true });
}
export async function setLast(cid, lid) {
  if (!S.user) return;
  await setDoc(doc(db, "progress", S.user.uid), { last: { cid, lid, at: Date.now() } }, { merge: true }).catch(() => {});
}
export async function uploadFile(path, file, onProgress) {
  if (!storage) throw new Error("File uploads need Firebase Storage. Switch it on in the Firebase console.");
  const ref = ST.ref(storage, path);
  const task = ST.uploadBytesResumable(ref, file, { contentType: file.type, cacheControl: "public, max-age=31536000" });
  await new Promise((res, rej) => task.on("state_changed", s => onProgress?.(s.bytesTransferred / s.totalBytes), rej, res));
  return ST.getDownloadURL(ref);
}
let storageOk = true;
// The deploy workflow sets settings/site.storage = true only when a Storage bucket exists (Blaze plan).
const storageOn = () => !!storage && storageOk && S.settings.storage === true;
/** Saves a photo: Firebase Storage when available (Blaze plan), otherwise a small image stored in the database. */
export async function saveImage(path, file, onProgress, max = 800) {
  if (storageOn()) {
    try { return await uploadFile(path, await shrinkImage(file, 1400), onProgress); }
    catch (e) { if (e.code === "storage/unauthorized" && S.isAdmin) throw e; storageOk = false; }
  }
  onProgress?.(1);
  return imageDataURL(file, max);
}
export const storageAvailable = () => storageOn();
export async function submitUpiPayment({ kind, itemId, utr, proof }) {
  const item = kind === "plan" ? S.plans.find(p => p.id === itemId) : S.courses.find(c => c.id === itemId);
  if (!item) throw new Error("That plan or course is no longer available.");
  const payRef = doc(collection(db, "payments"));
  let proofUrl = "";
  if (proof) proofUrl = await saveImage(`proofs/${S.user.uid}/${payRef.id}.jpg`, proof, null, 900).catch(() => "");
  const b = writeBatch(db);
  b.set(payRef, {
    uid: S.user.uid, name: S.profile?.name || S.user.displayName || "", phone: S.profile?.phone || "", email: S.user.email || "",
    kind, itemId, itemName: kind === "plan" ? `${item.name} plan` : item.title, amount: item.price,
    months: kind === "plan" ? item.months : Number(item.accessMonths || 0),
    method: "upi", utr, proof: proofUrl, status: "pending", createdAt: Date.now()
  });
  b.set(doc(db, "utrs", utr), { uid: S.user.uid, paymentId: payRef.id });
  try { await b.commit(); }
  catch (e) { if (e.code === "permission-denied") throw new Error("This UPI reference number was already used, or the price changed. Check the number and try again."); throw e; }
  return payRef.id;
}
export async function gatewayStatus() {
  if (S.gateway) return S.gateway;
  try { S.gateway = await call("gatewayStatus"); } catch (e) { S.gateway = { enabled: false }; }
  return S.gateway;
}
export const createOrder = (kind, itemId) => call("createOrder", { kind, itemId });
export const verifyPayment = r => call("verifyPayment", r);
export async function sendEnquiry(e) {
  const ref = doc(collection(db, "enquiries"));
  await setDoc(ref, { name: e.name.trim(), phone: digits(e.phone), msg: (e.msg || "").trim().slice(0, 1000), createdAt: Date.now(), status: "new" });
  return ref.id;
}
/** Automatic call-back: the OTP server asks the OmniDimension voice agent to call this enquiry's number. */
export const callbackEnabled = () => !!otpBase() && S.settings.callbackReady === true && S.settings.callbackOn !== false;
export async function requestCallback(enquiryId) {
  try {
    const r = await fetch(otpBase() + "/callback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ enquiryId }) });
    return await r.json().catch(() => ({}));
  } catch (e) { return { queued: false }; }
}

/** Admin: ask the AI agent to call an enquiry right now (no time window or limits) and get the exact result back. */
export const adminCallReady = () => !!otpBase() && S.settings.callbackReady === true;
export async function adminCallNow(enquiryId) {
  try {
    const token = await auth.currentUser.getIdToken();
    const r = await fetch(otpBase() + "/callback", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" }, body: JSON.stringify({ enquiryId }) });
    const j = await r.json().catch(() => ({}));
    return { ok: j.queued === true, message: j.message || (r.ok ? "Done." : "Call service error " + r.status) };
  } catch (e) { return { ok: false, message: "Could not reach the call server. Check the internet and try again." }; }
}

/* ---------- admin actions ---------- */
const note = (b, to, title, body, link = "#/dashboard") => b.set(doc(collection(db, "notifications")), { to, title, body, link, createdAt: Date.now() });
export async function approvePayment(p) {
  const b = writeBatch(db);
  const acc = applyGrant(S.adm.access[p.uid], p.kind, p.itemId, p.months);
  b.update(doc(db, "payments", p.id), { status: "approved", reviewedAt: Date.now(), reviewedBy: S.user.email, note: "" });
  b.set(doc(db, "access", p.uid), acc, { merge: true });
  note(b, p.uid, "Payment confirmed", `Your ${p.itemName} access is open. Happy cooking!`);
  await b.commit();
  return acc;
}
export async function rejectPayment(p, reason) {
  const b = writeBatch(db);
  b.update(doc(db, "payments", p.id), { status: "rejected", reviewedAt: Date.now(), reviewedBy: S.user.email, note: reason });
  if (p.utr) b.delete(doc(db, "utrs", p.utr));
  note(b, p.uid, "Payment not confirmed", `${reason}. Please check the UPI reference number or pay again.`, "#/payments");
  await b.commit();
}
export async function grantManual(uidv, { kind, itemId, months, amount, method }) {
  const b = writeBatch(db);
  const u = S.adm.users.find(x => x.id === uidv) || {};
  const item = kind === "plan" ? S.plans.find(p => p.id === itemId) : S.courses.find(c => c.id === itemId);
  const acc = applyGrant(S.adm.access[uidv], kind, itemId, months);
  b.set(doc(db, "access", uidv), acc, { merge: true });
  if (amount > 0) b.set(doc(collection(db, "payments")), { uid: uidv, name: u.name || "", phone: u.phone || "", email: u.email || "", kind, itemId, itemName: kind === "plan" ? `${item?.name || ""} plan` : item?.title || "", amount, months, method, status: "approved", createdAt: Date.now(), reviewedAt: Date.now(), reviewedBy: S.user.email });
  note(b, uidv, "Access added", `The academy opened ${kind === "plan" ? "all courses" : item?.title || "a course"} for you.`);
  await b.commit();
}
export async function setAccess(uidv, patch) { await setDoc(doc(db, "access", uidv), { ...patch, updatedAt: Date.now() }, { merge: true }); }
export async function revokeCourse(uidv, cid) {
  const acc = S.adm.access[uidv] || {}; const courses = { ...(acc.courses || {}) }; delete courses[cid];
  await setDoc(doc(db, "access", uidv), { ...acc, courses, updatedAt: Date.now() });
}
export async function saveCourse(c) {
  const { id, ...data } = c;
  data.updatedAt = Date.now(); data.createdAt = data.createdAt || Date.now();
  await setDoc(doc(db, "courses", id), data);
  // keep the "free" flag on every lesson's content in step with the course
  const b = writeBatch(db); let n = 0;
  for (const l of data.lessons) { b.set(doc(db, "lessonContent", contentId(id, l.id)), { courseId: id, lessonId: l.id, free: !!(l.free || data.isFree) }, { merge: true }); n++; }
  if (n) await b.commit();
}
export async function saveContent(cid, lid, patch) {
  await setDoc(doc(db, "lessonContent", contentId(cid, lid)), { courseId: cid, lessonId: lid, ...patch, updatedAt: Date.now() }, { merge: true });
  delete S.content[contentId(cid, lid)];
}
export async function adminContent(cid, lid) {
  const s = await getDoc(doc(db, "lessonContent", contentId(cid, lid)));
  return s.exists() ? s.data() : {};
}
export async function deleteCourse(c) {
  const b = writeBatch(db);
  b.delete(doc(db, "courses", c.id));
  c.lessons.forEach(l => b.delete(doc(db, "lessonContent", contentId(c.id, l.id))));
  await b.commit();
}
export const deleteLessonContent = (cid, lid) => deleteDoc(doc(db, "lessonContent", contentId(cid, lid)));
export const savePlan = p => { const { id, ...d } = p; return setDoc(doc(db, "plans", id || rid("plan_")), d); };
export const deletePlan = id => deleteDoc(doc(db, "plans", id));
export const saveSettings = patch => setDoc(doc(db, "settings", "site"), patch, { merge: true });
export const saveReview = r => { const { id, ...d } = r; return setDoc(doc(db, "reviews", id || rid("rev_")), d); };
export const deleteReview = id => deleteDoc(doc(db, "reviews", id));
export const setEnquiry = (id, status) => updateDoc(doc(db, "enquiries", id), { status });
export const deleteEnquiry = id => deleteDoc(doc(db, "enquiries", id));
export async function broadcast(title, body, to = "all") { const b = writeBatch(db); note(b, to, title, body); await b.commit(); }
export const deleteNote = id => deleteDoc(doc(db, "notifications", id));
export const setStaff = (email, makeAdmin) => call("setStaff", { email, makeAdmin });

/* ---------- starter content for a brand-new website ---------- */
export async function loadStarter(COURSES, PLANS) {
  const b = writeBatch(db);
  b.set(doc(db, "settings", "site"), { ...DEFAULT_SETTINGS, createdAt: Date.now() }, { merge: true });
  PLANS.forEach((p, i) => { const { id, ...d } = p; b.set(doc(db, "plans", id), { ...d, order: i, active: true }); });
  COURSES.forEach((c, i) => {
    const lessons = c.lessons.map(([t, dur, free], j) => ({ id: `l${j + 1}`, t, dur, free: !!free }));
    b.set(doc(db, "courses", c.id), { title: c.title, hi: c.hi, level: c.level, blurb: c.blurb, about: c.about || "", cover: c.cover || "", price: 0, accessMonths: 0, isFree: false, published: true, sample: true, order: i, lessons, createdAt: Date.now() });
    lessons.forEach((l, j) => {
      const r = c.recipeAt === j ? c.recipe : null;
      b.set(doc(db, "lessonContent", contentId(c.id, l.id)), { courseId: c.id, lessonId: l.id, free: l.free, video: "", notes: "", ...(r ? { dish: r.dish, serves: r.serves, ing: r.ing.map(([q, n]) => ({ q, n })), steps: r.steps } : {}) });
    });
  });
  await b.commit();
}
/** Deletes every course still marked as sample content, with its lessons. */
export async function removeSampleCourses() {
  for (const c of S.courses.filter(x => x.sample)) await deleteCourse(c);
}
export async function anyCourses() { const s = await getDocs(query(collection(db, "courses"), limit(1))); return !s.empty; }
