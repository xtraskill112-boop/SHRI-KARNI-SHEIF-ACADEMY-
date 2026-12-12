# Fingerprint login (ez-fingerprint)

Students can log in with their phone's fingerprint or face unlock (Android fingerprint, iPhone Face ID / Touch ID, Windows Hello) instead of typing a password. It uses [ez-fingerprint](https://github.com/nittinbhagaaat/ez-fingerprint) (WebAuthn / passkeys). It is **not** browser tracking: the fingerprint never leaves the phone. The server stores only each device's public key.

## Student ke liye

1. Pehli baar email + password se login karo.
2. **Account → Profile** mein neeche **Fingerprint login** card hai. **Turn on fingerprint login** dabao aur phone par ungli lagao (ya face).
3. Agli baar login page par **Log in with fingerprint** dabao. Email pehle se bhara hota hai, bas ungli lagao.

- Button sirf usi phone / laptop par dikhta hai jismein fingerprint, face ya screen lock ho.
- Har phone par ek baar alag se on karna hota hai (10 devices tak).
- **Turn off on all devices** se sab phones se band ho jata hai. Password hamesha chalta rehta hai.
- Admin login par fingerprint nahi hai. Admin password se hi login karta hai.

## Kaise bana hai

| Part | Where |
| --- | --- |
| Browser library: `ez-fingerprint/client` 1.0.1, copied unchanged from npm | `public/js/vendor/ez-fingerprint.js` |
| Login button, Profile card | `public/js/site.js`, `public/js/student.js`, `public/js/data.js` |
| Server: ez-fingerprint's four routes (`register/start`, `register/finish`, `login/start`, `login/finish`) plus `status` and `remove` | `otp-worker/fingerprint.js` (the same Cloudflare Worker as email OTP and call-back) |
| Stored device keys | Firestore `fingerprints/*` (the website cannot read them; see `firestore.rules`) |

ez-fingerprint's own server part is Express middleware, which cannot run on the free Firebase plan, so the same routes and request/response shapes run in the Cloudflare Worker on `@simplewebauthn/server` 14.2.0, the library ez-fingerprint is built on. After a fingerprint login the worker returns a Firebase custom token, signed with the `FIREBASE_SERVICE_ACCOUNT` key, and the website signs in with it.

Safety:
- A fingerprint can be added only to the account that is logged in. The email comes from the Firebase login, never from the request.
- Every login needs a fresh, single-use challenge that expires in 5 minutes. The device must confirm it is the owner (fingerprint, face or PIN).
- At most 30 fingerprint login attempts per hour from one internet connection.

Nothing to set up: it switches on with the next deploy, wherever email OTP is set up. To hide it, set `fingerprintOn: false` in Firestore `settings/site`.

Test: `node tests/fingerprint.mjs`. It needs the emulators and `npm run dev --prefix otp-worker`, and uses Chromium's virtual fingerprint sensor.
