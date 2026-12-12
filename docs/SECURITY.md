# Security audit — Shri Karni Chef Academy

Audit date: 12 December 2026. Scope: the website (`public/`), database and file rules
(`firestore.rules`, `storage.rules`), Cloud Functions (`functions/`), the Cloudflare Worker
(`otp-worker/`), the deploy and test workflows, all dependencies and the full Git history.

Every fix below is covered by an automated test. `tests/rules.mjs` (34 checks) now also runs in CI
(`.github/workflows/test.yml`). Against the **old** rules it fails 10 checks; against the new rules
all 34 pass.

## Summary

| # | Finding | Severity | Status |
|---|---------|----------|--------|
| 1 | Course payment could ask for lifetime access (`months: 0`) | **High** | Fixed |
| 2 | Payment for a switched-off plan or unpublished course, or with a fake item name | Medium | Fixed |
| 3 | Payment could carry extra fields or someone else's email | Medium | Fixed |
| 4 | Payment screenshot could point to any website (tracking / phishing link shown to admin) | Medium | Fixed |
| 5 | Student profile could claim a different email address | Medium | Fixed |
| 6 | Payment screenshot upload accepted SVG (an "image" that can run script) | Medium | Fixed |
| 7 | `javascript:` links possible in social links, map link and notification links | Medium | Fixed |
| 8 | CSV export open to spreadsheet formula injection | Medium | Fixed |
| 9 | QR-code script loaded from a CDN without an integrity check | Medium | Fixed |
| 10 | No Content-Security-Policy, HSTS or Permissions-Policy headers | Medium | Fixed |
| 11 | Auto-call "fresh enquiry" check trusted a time sent by the browser | Low | Fixed |
| 12 | Enquiry phone number accepted letters / HTML | Low | Fixed |
| 13 | Lesson progress accepted any extra data | Low | Fixed |
| 14 | Outdated packages with known advisories (functions 9, worker 3) | Medium | Fixed (now 0) |
| 15 | `tar` advisory inside `firebase-tools` (developer/deploy tool only) | Low | Accepted, see below |
| 16 | Unused file `public/img/logo-white.svg` was being published | Info | Removed |

No secrets were found in the code or the Git history.

## 1. Secrets & environment

**What was checked.** Every commit in the Git history was scanned for Google, Razorpay, Brevo,
GitHub, AWS, OmniDimension and 21st keys, private keys and passwords. `.gitignore`, every `.env`
file, and what Firebase Hosting actually publishes were checked too.

**Result: no leak.**
- The only key in the code is the Firebase *web* API key in `public/js/config.js`. That key is
  public by design: it only identifies the project. Access is controlled by the database rules,
  not by hiding it. Recommended extra step (manual, below): restrict it to your domains in Google
  Cloud Console.
- `functions/.env.demo-skca` holds only `RAZORPAY_KEY_ID=rzp_mock_local`, a fake value for local tests.
- Real secrets (Razorpay secret, Brevo key, OmniDimension key, service account, admin password)
  live only in GitHub Actions secrets and Cloudflare Worker secrets. The deploy writes them to a
  temporary file, uploads them, and deletes the file.
- `.gitignore` blocks `service-account*.json`, `.env`, `secrets.json` and `functions/.secret.local`.
- Hosting publishes only `public/` and skips dot-files, so no config or `.env` file is reachable online.
- **Removed:** `public/img/logo-white.svg` was unused but published. (`scripts/make-logo.py` writes
  its own copy to `out/`, which is not published.)

## 2. Authentication & access control

**Admin routes.** In a single-page website, `#/admin` is part of the JavaScript every visitor
downloads, so it cannot truly be hidden. Hiding the link would only be cosmetic. The real
protection, which is already in place and tested:
- Admin rights are a **custom claim** (`admin: true`) on the Firebase login. Only the server-side
  script `scripts/create-admin.mjs` (run by the deploy with the service account) can set it.
  Only the **owner** claim can add staff (`setStaff` Cloud Function).
- Every admin read and write is checked by `firestore.rules` on Google's servers. A student who
  opens `#/admin/payments` sees the login form, and their requests for admin data are refused.
  Tested in `tests/e2e.mjs`: student can't list students, read other payments, approve their own
  payment, give themselves access or read paid videos.

**Passwords.** The website never stores passwords. Firebase Authentication stores them hashed
with scrypt (salted, memory-hard). The admin password exists only as the `ADMIN_PASSWORD` GitHub
secret. Fingerprint login stores only public keys, in a collection the website cannot read at all.

**Role-based access, fixed holes** (`firestore.rules`):
1. **High — lifetime access trick.** A student could submit a course payment with `months: 0`.
   The admin approval code treats "no months" as *lifetime*, so approving a normal-looking
   ₹1,499 payment would have granted lifetime access. Now `months` must equal the course's
   `accessMonths` (and the plan's `months` for plans).
2. Payments for a **switched-off plan** or an **unpublished course** were accepted at the old
   price, and the item name was free text (a student could write "Lifetime all-courses plan").
   Now the plan must be active, the course published, and the item name must match the real one.
3. Payments could include **extra fields** and **someone else's email**. Now only the exact
   expected fields are allowed, and the email must be the logged-in student's own.
5. A new profile could claim **another person's email**, which would mislead the admin's
   student list, search and exports. Now it must match the login email.

## 3. Input & API protection

**XSS.** All text from the database is escaped (`esc()`) before it is shown. No unsafe
`eval` / `document.write` patterns exist in the site code. Fixed:
- 7. **Links**: social links, the map link and notification links were escaped but not checked,
  so a `javascript:` link would run code when clicked. A staff account (or a stolen one) could
  plant one to target the owner. New `safeUrl()` (`public/js/ui.js`) allows only `https:`,
  `http:`, `tel:`, `mailto:`, `upi:` and the site's own links. Anything else becomes `#`.
- 6. **SVG uploads**: payment screenshots could be uploaded as SVG, which can contain script.
  `storage.rules` now accepts only JPEG, PNG and WebP (the website always sends JPEG).
- 4. **Screenshot links**: the screenshot field could hold any URL. When the admin opened the
  payment, it could load a tracking image (revealing the admin's IP) or a fake page. Now it
  must be an inline JPEG/PNG/WebP image, or a file in that student's own folder in this
  project's storage, under 400 KB.

**Form data.** Enquiries now need a 10–15 digit phone number and exactly the expected fields.
Lesson progress accepts only its two fields. Text lengths are limited in the rules.

**CSV injection (8).** A student named `=HYPERLINK("http://evil…")` would become a live formula
when the admin opened an export in Excel or Google Sheets. Cells starting with `= + - @` are now
prefixed with `'`, which is the standard defence.

**Rate limiting.** The Cloudflare Worker limits:
- email OTP: 1 per minute and 8 per hour per user, 5 tries per code;
- fingerprint sign-in: 30 starts per hour per IP;
- AI call-back: 1 per number per 6 hours, 3 per IP per day, 20 per day in total.

Failed calls don't use up the limits. Firebase Authentication has its own brute-force protection
for logins.

**API endpoints.** Every Worker endpoint checks a Firebase ID token against Google's public
keys, or is limited as above. Payment endpoints verify Razorpay signatures with HMAC and a
constant-time comparison.
- 11. The call-back endpoint decided whether an enquiry was "fresh" (≤ 10 minutes) using a
  `createdAt` value written by the browser. Someone could set a future time and trigger calls
  later. It now uses the server's own creation time for the document.

**Residual risk.** The call-back form can still make the AI call any Indian mobile number,
within the limits above. Adding Cloudflare Turnstile (a free invisible CAPTCHA) would stop bots
completely. It needs a site key and secret from your Cloudflare account.

## 4. Configuration & headers

**CORS.** The Worker answers only the origins in `ALLOWED_ORIGINS` (your website), not `*`.
Callable Cloud Functions also check the login token.

**Security headers (10)** added in `firebase.json`, on top of the existing `nosniff`,
`Referrer-Policy` and `X-Frame-Options`:
- `Content-Security-Policy`: scripts may come only from the site itself, Firebase (gstatic) and
  Razorpay. Plus `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` and
  `frame-ancestors 'self'` (no clickjacking). Videos are allowed from YouTube (no-cookie), Vimeo
  and Google Drive frames only. All test suites now **fail if the policy blocks anything**, so it
  can't silently break the site.
- `Strict-Transport-Security`: browsers always use HTTPS (1 year).
- `Permissions-Policy`: camera, microphone, location, USB and serial are switched off. Payment
  is allowed only for the site and Razorpay. Passkeys/fingerprint only for the site.
- `Cross-Origin-Opener-Policy: same-origin-allow-popups` (keeps Google sign-in and Razorpay popups working).

**QR script (9).** The UPI QR library was loaded from cdnjs without an integrity hash, so a
compromised CDN could have run code on your payment page. It is now served from your own site
(`public/js/vendor/qrcode.min.js`). The file was checked against cdnjs's published SHA-512 hash.

**Debug mode.** There is no debug mode in production. No `console.log` calls are in the site
code. The emulator shortcuts in the Worker switch on only when `AUTH_EMULATOR_HOST` or
`MAIL_MODE` are set, which only the local `npm run dev` script does.

## 5. Database & dependencies

**Database access.** Rules deny by default. Website text (`settings`), plans, reviews and
published courses are readable by everyone on purpose, because they are the public website; every
field in `settings/site` was checked and holds only public information. Everything else allows only
its owner or admins.
Server-only collections (fingerprint keys, staff list, other students' payments) can't be read
from the website at all (tested).

**Package updates (14):**

| Package | Before | After |
|---|---|---|
| Firebase JS SDK (website, `public/js/fb.js`) | 11.10.0 | 13.5.0 |
| `firebase-admin` (functions, scripts, tests) | 13.10.0 | 14.6.0 |
| `firebase-functions` | 6.6.0 | 7.4.0 |
| `wrangler` (Worker deploy tool) | 4.163.0 | 4.173.1 |
| `firebase-tools` (deploy tool) | 15.34.2 | 15.39.0 (latest) |
| `axe-core` (accessibility tests) | ^4.10.2 | ^4.14.1 |

`npm audit` before → after: functions 9 (1 high) → **0**; otp-worker 3 high → **0**.

`firebase-admin` 14 removed the old `admin.auth()` / `admin.firestore()` style. All code was moved
to the modular API (`getAuth()`, `getFirestore()`), including the deploy step that writes
`settings/site`. That step was run against the emulator to confirm it works.

**15. Accepted: `tar` advisory in `firebase-tools`.** The root project still reports 1 high and
14 moderate advisories. They are all inside `firebase-tools`, which is already the newest
version. `npm audit`'s only offered "fix" is downgrading to 14.x. These packages run only on a
developer machine or in GitHub Actions to deploy. They are never part of the website. The `tar`
issue needs a malicious archive to be unpacked, and the tool only unpacks Google's own emulator
downloads. This will go away when `firebase-tools` updates `tar`.

## Bug found while testing (not a security issue)

Right after admin login, the page showed the dashboard and then jumped from `#/admin` to
`#/admin/dash`. Changing page closes any open dialog, so a fast click on "Load sample content"
lost its confirm box. The jump was removed. `#/admin` already shows the dashboard. `tests/e2e.mjs`
now also saves a screenshot of every page if a run crashes.

## Tests run on the final code

- `tests/e2e.mjs`: 31/31, on a fresh database, with the CSP watcher.
- `tests/a11y.mjs`: no accessibility problems, nothing blocked by the CSP.
- `tests/rules.mjs`: 34/34. The old rules failed 10.
- `tests/otp.mjs`, `tests/callback.mjs`, `tests/fingerprint.mjs` and `otp-worker/test.mjs`: all passed.

## What you should do yourself

1. **Restrict the Firebase web API key**: Google Cloud Console → APIs & Services → Credentials →
   "Browser key". Set *Application restrictions* to "Websites" with
   `shri-karni-chef-academy.web.app/*` and `shri-karni-chef-academy.firebaseapp.com/*`.
2. **Rotate any key that was ever pasted into a chat** (for example the 21st.dev key), and keep
   new ones only in GitHub secrets.
3. Turn on **2-step verification** for the Google, GitHub, Cloudflare, Razorpay and OmniDimension
   accounts. Whoever controls those controls the site.
4. Optional: add **Cloudflare Turnstile** to the call-back form (see section 3).
5. Give staff accounts only to people you trust. A staff account can change website text and
   approve payments.
