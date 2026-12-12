/**
 * Shri Karni Chef Academy — Cloud Functions
 *
 *  createOrder     (callable)  creates a Razorpay order for a plan or a course, using the price stored in Firestore
 *  verifyPayment   (callable)  checks the Razorpay signature and opens the student's access straight away
 *  razorpayWebhook (HTTP)      the same, from Razorpay's server, in case the student closes the page mid-payment
 *  gatewayStatus   (callable)  tells the website whether online payments are switched on
 *  setStaff        (callable)  the owner gives or removes admin rights for another account
 *
 * Razorpay keys live in Secret Manager (set by the deploy workflow). When they're missing, online payment
 * is reported as off and students pay by UPI with admin approval instead.
 */
const crypto = require("node:crypto");
const { onCall, onRequest, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret, defineString } = require("firebase-functions/params");
const { setGlobalOptions } = require("firebase-functions/v2");
const logger = require("firebase-functions/logger");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();
setGlobalOptions({ region: "asia-south1", maxInstances: 5 });

const RAZORPAY_KEY_ID = defineString("RAZORPAY_KEY_ID", { default: "" });
const RAZORPAY_KEY_SECRET = defineSecret("RAZORPAY_KEY_SECRET");
const RAZORPAY_WEBHOOK_SECRET = defineSecret("RAZORPAY_WEBHOOK_SECRET");
const SECRETS = [RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET];

const isSet = (v) => !!v && v !== "unset" && v.length > 5;
const mockMode = () => process.env.FUNCTIONS_EMULATOR === "true" && RAZORPAY_KEY_ID.value().startsWith("rzp_mock");
const gatewayOn = () => isSet(RAZORPAY_KEY_ID.value()) && isSet(RAZORPAY_KEY_SECRET.value());

/** What a payment unlocks, applied on top of the student's current access (renewals extend, never shorten). */
function applyGrant(access, pay, now) {
  const out = { allUntil: access.allUntil || 0, courses: { ...(access.courses || {}) }, blocked: !!access.blocked };
  const addMonths = (from, m) => { const d = new Date(from); d.setMonth(d.getMonth() + m); return d.getTime(); };
  if (pay.kind === "plan") {
    out.allUntil = addMonths(Math.max(now, out.allUntil), pay.months || 1);
  } else {
    const LIFETIME = 4102444800000; // 1 Jan 2100
    out.courses[pay.itemId] = pay.months ? addMonths(Math.max(now, out.courses[pay.itemId] || 0), pay.months) : LIFETIME;
  }
  out.updatedAt = now;
  return out;
}

/** Marks a Razorpay payment paid and opens access. Safe to call more than once for the same order. */
async function settle(orderId, paymentId, source) {
  const payRef = db.collection("payments").doc(orderId);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(payRef);
    if (!snap.exists) throw new HttpsError("not-found", "Unknown order");
    const pay = snap.data();
    if (pay.status === "paid") return { already: true, pay };
    const accRef = db.collection("access").doc(pay.uid);
    const acc = await tx.get(accRef);
    const now = Date.now();
    const next = applyGrant(acc.exists ? acc.data() : {}, pay, now);
    tx.set(accRef, next, { merge: true });
    tx.update(payRef, { status: "paid", paidAt: now, razorpay: { orderId, paymentId }, settledBy: source });
    tx.create(db.collection("notifications").doc(), {
      to: pay.uid, createdAt: now, link: "#/dashboard",
      title: "Payment received", body: `Your ${pay.itemName} access is open. Happy cooking!`
    });
    return { already: false, pay: { ...pay, status: "paid" } };
  });
}

exports.gatewayStatus = onCall({ secrets: SECRETS }, () => ({ enabled: gatewayOn() || mockMode(), keyId: RAZORPAY_KEY_ID.value() || null }));

exports.createOrder = onCall({ secrets: SECRETS }, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Please log in first.");
  if (!gatewayOn() && !mockMode()) throw new HttpsError("failed-precondition", "Online payment is not switched on yet. Please pay by UPI.");
  const { kind, itemId } = req.data || {};
  if (!["plan", "course"].includes(kind) || typeof itemId !== "string" || !itemId) throw new HttpsError("invalid-argument", "Choose a plan or a course.");

  const itemSnap = await db.collection(kind === "plan" ? "plans" : "courses").doc(itemId).get();
  if (!itemSnap.exists) throw new HttpsError("not-found", "That plan or course no longer exists.");
  const item = itemSnap.data();
  if (kind === "plan" && item.active === false) throw new HttpsError("failed-precondition", "This plan is not on sale.");
  if (kind === "course" && (!item.published || !(item.price > 0))) throw new HttpsError("failed-precondition", "This course can't be bought on its own.");
  const amount = Math.round(Number(item.price) * 100);
  if (!(amount >= 100)) throw new HttpsError("failed-precondition", "Price is not set.");

  const access = await db.collection("access").doc(req.auth.uid).get();
  if (access.exists && access.data().blocked) throw new HttpsError("permission-denied", "Your account is paused. Please contact the academy.");
  const profile = (await db.collection("users").doc(req.auth.uid).get()).data() || {};

  let orderId;
  if (mockMode()) {
    orderId = "order_mock" + crypto.randomBytes(6).toString("hex");
  } else {
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Basic " + Buffer.from(`${RAZORPAY_KEY_ID.value()}:${RAZORPAY_KEY_SECRET.value()}`).toString("base64")
      },
      body: JSON.stringify({ amount, currency: "INR", receipt: `skca_${Date.now()}`, notes: { uid: req.auth.uid, kind, itemId } })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.id) {
      logger.error("Razorpay order failed", { status: res.status, body });
      throw new HttpsError("unavailable", "Couldn't start the payment. Please try again or pay by UPI.");
    }
    orderId = body.id;
  }

  await db.collection("payments").doc(orderId).set({
    uid: req.auth.uid, name: profile.name || "", phone: profile.phone || "", email: profile.email || req.auth.token.email || "",
    kind, itemId, itemName: kind === "plan" ? `${item.name} plan` : item.title,
    amount: amount / 100, months: kind === "plan" ? Number(item.months || 1) : Number(item.accessMonths || 0),
    method: "razorpay", status: "created", createdAt: Date.now()
  });
  return { orderId, amount, currency: "INR", keyId: RAZORPAY_KEY_ID.value(), mock: mockMode() };
});

exports.verifyPayment = onCall({ secrets: SECRETS }, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Please log in first.");
  const { orderId, paymentId, signature } = req.data || {};
  if (![orderId, paymentId, signature].every((v) => typeof v === "string" && v.length < 200)) throw new HttpsError("invalid-argument", "Missing payment details.");
  const secret = mockMode() ? "mock_secret" : RAZORPAY_KEY_SECRET.value();
  const expected = crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const ok = expected.length === signature.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  if (!ok) throw new HttpsError("permission-denied", "Payment could not be verified.");
  const pay = await db.collection("payments").doc(orderId).get();
  if (!pay.exists || pay.data().uid !== req.auth.uid) throw new HttpsError("not-found", "Unknown order");
  const r = await settle(orderId, paymentId, "checkout");
  return { ok: true, itemName: r.pay.itemName };
});

exports.razorpayWebhook = onRequest({ secrets: SECRETS }, async (req, res) => {
  if (req.method !== "POST") return res.status(405).send("POST only");
  const secret = RAZORPAY_WEBHOOK_SECRET.value();
  if (!isSet(secret)) return res.status(503).send("Webhook secret not set");
  const sig = req.get("x-razorpay-signature") || "";
  const expected = crypto.createHmac("sha256", secret).update(req.rawBody).digest("hex");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return res.status(401).send("Bad signature");
  const event = req.body || {};
  try {
    if (event.event === "payment.captured" || event.event === "order.paid") {
      const p = event.payload?.payment?.entity;
      if (p?.order_id) await settle(p.order_id, p.id, "webhook");
    } else if (event.event === "payment.failed") {
      const p = event.payload?.payment?.entity;
      if (p?.order_id) {
        const ref = db.collection("payments").doc(p.order_id);
        const snap = await ref.get();
        if (snap.exists && snap.data().status === "created") await ref.update({ status: "failed", note: p.error_description || "Payment failed" });
      }
    }
  } catch (e) {
    logger.error("Webhook handling failed", e);
    return res.status(500).send("error");
  }
  return res.status(200).send("ok");
});

exports.setStaff = onCall(async (req) => {
  if (!req.auth?.token?.owner) throw new HttpsError("permission-denied", "Only the owner can manage staff.");
  const { email, makeAdmin } = req.data || {};
  if (typeof email !== "string" || !email.includes("@")) throw new HttpsError("invalid-argument", "Enter the staff member's login email.");
  let user;
  try { user = await getAuth().getUserByEmail(email.trim().toLowerCase()); }
  catch { throw new HttpsError("not-found", "No account with that email. Ask them to register on the website first."); }
  if (user.uid === req.auth.uid) throw new HttpsError("failed-precondition", "You can't change your own rights.");
  const claims = { ...(user.customClaims || {}) };
  if (makeAdmin) claims.admin = true; else { delete claims.admin; delete claims.owner; }
  await getAuth().setCustomUserClaims(user.uid, claims);
  const staffRef = db.collection("staff").doc(user.uid);
  if (makeAdmin) await staffRef.set({ email: user.email, name: user.displayName || "", addedAt: Date.now() });
  else await staffRef.delete();
  return { ok: true, uid: user.uid };
});

