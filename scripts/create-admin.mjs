#!/usr/bin/env node
/**
 * Creates (or updates) the academy owner's admin login.
 *
 *   ADMIN_USERNAME=Omkarshing94 ADMIN_PASSWORD='...' GOOGLE_APPLICATION_CREDENTIALS=service-account.json \
 *   FIREBASE_PROJECT_ID=your-project node scripts/create-admin.mjs
 *
 * The admin logs in on the website at  #/admin  with the username and password.
 * Behind the scenes the username maps to the email  <username>@admin.shrikarniacademy.in  (no mail is ever sent there).
 * With FIREBASE_AUTH_EMULATOR_HOST set, it works against the local emulator instead.
 */
import { createRequire } from "node:module";
const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp } = require("firebase-admin/app"), { getAuth } = require("firebase-admin/auth"), { getFirestore, FieldValue } = require("firebase-admin/firestore");

const username = (process.env.ADMIN_USERNAME || "Omkarshing94").trim();
const password = process.env.ADMIN_PASSWORD || "";
const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT;
if (!password || password.replace(/\s/g, "").length < 6) {
  console.error("Set ADMIN_PASSWORD (at least 6 characters).");
  process.exit(1);
}
if (!/^[A-Za-z0-9._-]{3,40}$/.test(username)) {
  console.error("ADMIN_USERNAME may use letters, digits, dot, dash and underscore only.");
  process.exit(1);
}

initializeApp(projectId ? { projectId } : undefined);
const email = `${username.toLowerCase()}@admin.shrikarniacademy.in`;
// Spaces are ignored in admin passwords so "89496 55094" and "8949655094" both work.
const pass = password.replace(/\s/g, "");

let user;
try {
  user = await getAuth().getUserByEmail(email);
  await getAuth().updateUser(user.uid, { password: pass, displayName: username, disabled: false });
  console.log(`Updated admin login "${username}".`);
} catch (e) {
  if (e.code !== "auth/user-not-found") throw e;
  user = await getAuth().createUser({ email, password: pass, displayName: username, emailVerified: true });
  console.log(`Created admin login "${username}".`);
}
await getAuth().setCustomUserClaims(user.uid, { admin: true, owner: true });
await getFirestore().collection("staff").doc(user.uid).set({ email, name: username, owner: true, addedAt: Date.now() }, { merge: true });
console.log("Admin rights set. Log in at <your website>/#/admin");
process.exit(0);
