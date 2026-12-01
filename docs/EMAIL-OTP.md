# Email OTP setup (6-digit code)

Naya student register karta hai to uske email par 6-digit code jaata hai. Code daalne ke baad hi wo plan khareed sakta hai.

- Code server par banta hai (Cloudflare Worker), browser mein nahi.
- Code 5 minute mein expire ho jaata hai.
- 5 galat koshish ke baad code band ho jaata hai.
- Naya code 1 minute baad hi maang sakte hain.
- Email Brevo se jaata hai (300 email roz free).
- Google se login karne walon ka email pehle se verified hota hai. Unhe code nahi chahiye.

Kharcha: ₹0. Cloudflare aur Brevo dono free plan par chalte hain, card nahi lagta.

---

## 1. Cloudflare (server)

1. https://dash.cloudflare.com kholo aur login karo.
2. Left menu mein **Workers & Pages** ek baar kholo.
   - Pehli baar kholne par ye aapka `workers.dev` address banata hai.
   - Agar subdomain ka naam maange to koi bhi naam rakh do, jaise `shrikarni`.
3. **Account ID** copy karo. Ye Workers & Pages page par right side mein likha hota hai.
4. API token banao:
   1. Upar right mein profile icon → **My Profile** → **API Tokens** → **Create Token**.
   2. **Edit Cloudflare Workers** template ke saamne **Use template** dabao.
   3. **Account Resources** mein: Include → apna account.
   4. **Zone Resources** mein: Include → All zones.
   5. **Continue to summary** → **Create Token**.
   6. Token copy karo. Ye sirf ek baar dikhta hai.

## 2. Brevo (email bhejna)

1. https://app.brevo.com kholo aur login karo.
2. Sender add karo:
   1. Upar right mein naam → **Senders, Domains & Dedicated IPs** → **Senders** → **Add a sender**.
   2. Name: `Shri Karni Chef Academy`. Email: jis address se OTP jaana hai.
   3. Us email par aaya code daal kar sender verify karo.
3. API key banao:
   1. Upar right mein naam → **SMTP & API** → **API Keys** tab.
   2. **Generate a new API key** → naam `website-otp` → key copy karo.
4. Ek setting zaroor check karo. Brevo kabhi-kabhi naye IP se aayi request block kar deta hai, aur Cloudflare alag-alag IP se bhejta hai.
   - Agar email nahi jaate aur Brevo "unrecognised IP" ka email bhejta hai, to **Settings → Security → Authorised IPs** mein IP blocking band kar do.

> **Inbox ya Spam?** Sender `@gmail.com` wala ho to kai baar OTP spam mein jaata hai. Academy ka apna domain email (jaise `noreply@shrikarniacademy.in`) Brevo mein **Domains** se verify karoge to OTP seedha inbox mein aayega.

## 3. GitHub mein 4 secrets daalo

Repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**:

| Name | Value |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Step 1.4 wala token |
| `CLOUDFLARE_ACCOUNT_ID` | Step 1.3 wala Account ID |
| `BREVO_API_KEY` | Step 2.3 wali key |
| `BREVO_SENDER_EMAIL` | Step 2.2 mein verify kiya email |

Ye keys chat ya WhatsApp par kisi ko mat bhejna. Sirf GitHub secrets mein daalo.

## 4. Deploy chalao

Actions → **Deploy website** → **Run workflow** (branch `ccr-ad13d304-gf89xb`).

Run khatam hone par summary mein likha aayega: `Email OTP: https://skca-otp.<aapka-naam>.workers.dev`. Matlab OTP chalu ho gaya.

## 5. Test karo

1. Website kholo → **Login/Register** → apne email se naya account banao.
2. "Verify your email" page khulega aur email mein 6-digit code aayega. Spam folder bhi dekho.
3. Code daalo → "Email verified" → ab checkout khul jayega.
4. Admin panel → **Students** mein us student ke email ke saath **✓ verified** dikhega.

## Band ya chalu karna

Admin panel → **Website** → **Payments** box → "Students must verify their email with a 6-digit code before paying". Tick hatao aur Save karo, to OTP band ho jayega. Ye tabhi karna jab emails aana band ho jaayein.

## Problem aaye to

| Dikkat | Kya karein |
|---|---|
| Workflow: "No workers.dev address yet" | Cloudflare mein **Workers & Pages** ek baar kholo, phir workflow dobara chalao |
| Workflow: "Could not create the code store" | API token **Edit Cloudflare Workers** template se banao. Account ID dobara check karo |
| Code nahi aa raha | Spam folder dekho. Brevo → **Transactional → Logs** mein dekho email gaya ya nahi. Upar wali Authorised IPs setting check karo |
| "Could not reach the verification server" | Workflow summary mein OTP address hai ya nahi, ye check karo. Workflow dobara chalao |

Code kahan hai: `otp-worker/worker.js` (server), `public/js/site.js` (verify page), `firestore.rules` (verify ke bina payment nahi).
Tests: `npm test --prefix otp-worker` aur `node tests/otp.mjs` (emulator aur `npm run dev --prefix otp-worker` chalu hone chahiye).
