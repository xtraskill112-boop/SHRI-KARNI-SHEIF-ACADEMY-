// Firebase web config for the live project (these keys are public by design; security comes from firestore.rules).
// On Firebase Hosting the same config is also served at /__/firebase/init.json. Not used on localhost (emulators).
if (!["localhost", "127.0.0.1"].includes(location.hostname)) {
  window.SKCA_FIREBASE_CONFIG = {
    apiKey: "AIzaSyBrKLDS2Ek_j0r1T9xRkwICwlToX3XvoAg",
    authDomain: "shri-karni-chef-academy.firebaseapp.com",
    projectId: "shri-karni-chef-academy",
    storageBucket: "shri-karni-chef-academy.firebasestorage.app",
    messagingSenderId: "428431263420",
    appId: "1:428431263420:web:33f82bd23163ff8aa972b9",
    measurementId: "G-5S7925GXYB"
  };
}
