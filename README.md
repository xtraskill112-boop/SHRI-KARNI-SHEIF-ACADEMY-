# Shri Karni Chef Academy — Online Cooking Classes (LMS)

Premium plan website: students register, buy a plan or a single course, pay online (Razorpay) or by UPI QR, watch video
lessons with recipe cards, track progress and download certificates. The academy runs everything from the admin panel.

**Live address after deploy:** `https://<firebase-project-id>.web.app` · **Admin panel:** `…/#/admin`

## What's inside

| Students | Admin panel (`#/admin`) |
|---|---|
| Register / log in (email + password, optional Google), forgot password | Dashboard: students, active members, fees this month, 6-month chart, plans ending soon |
| Home page: courses, fees, how it works, chef, reviews, gallery, FAQ, enquiry form, WhatsApp button | **Payments**: approve/reject UPI payments (with screenshot), online payments open access automatically |
| Course page with free demo lessons and locked paid lessons | **Students**: search, filter, give/extend/remove access, block, cash payments, progress per course, CSV export |
| Checkout: **Razorpay** (UPI, cards, netbanking) with instant access, or **UPI QR** with admin approval | **Courses**: create/edit/delete, reorder, price per course, free courses, cover photos |
| Video player (YouTube unlisted / Vimeo / Google Drive / uploaded file) with a moving watermark | **Lessons**: add/reorder/delete, upload video or paste link, free demo toggle, ingredients, method, notes |
| Recipe card under every lesson, “mark as complete”, progress ring | **Fees & plans**: price, months, features, badge, on/off |
| Dashboard with member card, continue-watching, certificates | **Reports**: any date range, fees by month/method/item, payments & students CSV |
| Payment history, notifications, profile, printable certificate (PDF) | **Notifications** to all or one student · **Website** text, logo, chef, gallery, reviews, FAQ, contact, UPI · **Staff** admins, change password |

Security: Firestore rules let a student read paid videos only while their access is valid, never change their own access,
never approve their own payment, and never reuse a UPI reference number. Razorpay payments are verified on the server
(signature + webhook) before access opens.

## Tech

Plain HTML/CSS/JavaScript (no build step) on **Firebase**: Hosting, Authentication, Firestore, Storage, Cloud Functions
(Node 22, `asia-south1`) for Razorpay. Fonts from Google Fonts; Firebase SDK from gstatic.

```
public/            the website (index.html, css/app.css, js/*.js)
functions/         Razorpay order, verify, webhook; staff rights
firestore.rules    who can read/write what
storage.rules      uploads (photos, videos, payment screenshots)
scripts/create-admin.mjs   creates the admin login
tests/e2e.mjs      29 end-to-end checks on the Firebase emulators
.github/workflows  deploy.yml (go live) · test.yml (runs the checks)
```

## Go live

Follow **[docs/SETUP.md](docs/SETUP.md)** (about 20 minutes, once).

## Run on your computer

Needs Node 22 and Java 21.

```bash
npm ci && npm ci --prefix functions
printf 'RAZORPAY_KEY_SECRET=unset\nRAZORPAY_WEBHOOK_SECRET=unset\n' > functions/.secret.local
npm run emulators                      # website at http://127.0.0.1:5050
# second terminal: create an admin in the emulator
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_PROJECT_ID=demo-skca \
  ADMIN_PASSWORD=test-pass-123 node scripts/create-admin.mjs
```

Locally, online payment uses a fake Razorpay so the full flow can be tried without real money.
`npm test` runs every check (needs Playwright).
