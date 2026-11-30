// Firebase setup. On Firebase Hosting the config comes from /__/firebase/init.json automatically.
// On localhost it talks to the local emulators (npm run emulators).
const V = "11.10.0";
const base = `https://www.gstatic.com/firebasejs/${V}`;
const [appM, authM, fsM, stM, fnM] = await Promise.all([
  import(`${base}/firebase-app.js`), import(`${base}/firebase-auth.js`), import(`${base}/firebase-firestore.js`),
  import(`${base}/firebase-storage.js`), import(`${base}/firebase-functions.js`)
]);

const local = ["localhost", "127.0.0.1"].includes(location.hostname) && !window.SKCA_FIREBASE_CONFIG;
let config = window.SKCA_FIREBASE_CONFIG;
if (!config && local) config = { apiKey: "demo-key", authDomain: "demo-skca.firebaseapp.com", projectId: "demo-skca", storageBucket: "demo-skca.appspot.com", appId: "1:1:web:1" };
if (!config) {
  const r = await fetch("/__/firebase/init.json");
  if (!r.ok) throw new Error("Firebase config not found. Deploy to Firebase Hosting or set window.SKCA_FIREBASE_CONFIG in js/config.js.");
  config = await r.json();
}

export const app = appM.initializeApp(config);
export const auth = authM.getAuth(app);
export const db = fsM.getFirestore(app);
export const storage = config.storageBucket ? stM.getStorage(app) : null;
export const functions = fnM.getFunctions(app, "asia-south1");
export const emulator = local;
if (local) {
  authM.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  fsM.connectFirestoreEmulator(db, "127.0.0.1", 8080);
  if (storage) stM.connectStorageEmulator(storage, "127.0.0.1", 9199);
  fnM.connectFunctionsEmulator(functions, "127.0.0.1", 5001);
}
authM.setPersistence(auth, authM.browserLocalPersistence).catch(() => {});

export const A = authM, F = fsM, ST = stM;
export const call = (name, data) => fnM.httpsCallable(functions, name)(data).then(r => r.data);
