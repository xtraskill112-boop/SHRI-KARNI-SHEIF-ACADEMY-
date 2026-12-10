# Website live karne ka tareeka (ek baar, ~20 minute)

Sab kuch free tier me chalta hai. Online payment (Razorpay) ke liye Firebase ka **Blaze (pay-as-you-go)** plan chahiye.
Chhoti academy ke liye iska bill aam taur pe ₹0 ya kuch rupaye mahina aata hai (free limit kaafi badi hai).
Card daalna padta hai, aur budget alert ₹100 ka laga sakte ho.

> **Free (Spark) plan pe bhi chalta hai.** Website, login, courses, UPI QR payment + admin approval, progress,
> certificates sab free me. Photos database me chhoti karke save hoti hain. Videos YouTube (Unlisted) / Vimeo link se.
> Sirf ye do cheezein Blaze plan maangti hain: **Razorpay se automatic online payment** aur **video file upload**.
> Baad me Blaze le lo to bas "Deploy website" dobara chalao — dono apne aap chalu ho jayenge.

## 1. Firebase project banao
1. https://console.firebase.google.com → **Add project** → naam: `shri-karni-chef-academy` (jo **Project ID** mile, use note karo).
2. Google Analytics: off chalega.
3. Left me **Build → Authentication → Get started → Email/Password → Enable**. (Google login bhi chahiye to **Google → Enable**.)
4. **Upgrade → Blaze plan** (online payment aur photo/video upload ke liye). Billing → Budgets me ₹100 ka alert laga do.
5. **Build → Storage → Get started** → location `asia-south1 (Mumbai)`.

## 2. Service account key (GitHub ko deploy karne ki permission)
1. https://console.cloud.google.com/iam-admin/serviceaccounts?project=PROJECT_ID
2. **Create service account** → naam `github-deploy` → Role: **Owner** → Done.
3. Us account pe click → **Keys → Add key → Create new key → JSON**. File download hogi. Ye file kisi ko mat bhejna.

## 3. GitHub repo me secrets daalo
Repo → **Settings → Secrets and variables → Actions**

**Variables** tab → New variable:

| Name | Value |
|---|---|
| `FIREBASE_PROJECT_ID` | Step 1 wala Project ID |
| `ADMIN_USERNAME` | `Omkarshing94` (optional, ye default hai) |

**Secrets** tab → New secret:

| Name | Value |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | Step 2 wali JSON file ka poora content paste karo |
| `ADMIN_PASSWORD` | Admin ka password (spaces ignore hote hain) |
| `RAZORPAY_KEY_ID` | Razorpay Dashboard → Settings → API Keys → Key Id (`rzp_live_...`) |
| `RAZORPAY_KEY_SECRET` | Usi jagah ka Key Secret |
| `RAZORPAY_WEBHOOK_SECRET` | Step 5 me jo secret banaoge |

Razorpay abhi ready nahi hai to uske 3 secrets baad me daal sakte ho. Tab tak students UPI QR se pay karenge aur aap admin panel se approve karoge.

## 4. Deploy
Repo → **Actions → Deploy website → Run workflow**. 5-8 minute. End me summary me website ka link aata hai:
`https://PROJECT_ID.web.app` aur admin `https://PROJECT_ID.web.app/#/admin`.

Pehli baar admin panel kholo → **Load starter content** dabao → 6 sample courses + 2 plans (₹999/1 mahina, ₹5,999/6 mahine) aa jayenge.
Phir **Website** tab me UPI ID, chef ki photo, address, reviews daalo aur **Courses** me apni videos.

## 5. Razorpay (online payment, automatic access)
1. https://dashboard.razorpay.com pe account + KYC (PAN, bank account) complete karo.
2. **Settings → API Keys → Generate Live Key** → Key Id aur Secret ko Step 3 ke secrets me daalo.
3. **Settings → Webhooks → Add new webhook**
   - URL: `https://PROJECT_ID.web.app/api/razorpay-webhook`
   - Secret: koi bhi lamba random text → yahi `RAZORPAY_WEBHOOK_SECRET` me daalo
   - Events: `payment.captured`, `order.paid`, `payment.failed`
4. Actions → **Deploy website** dobara chalao. Admin → Website → Payments me “Online payments are ON” dikhega.

Razorpay har payment pe ~2% fee kaatta hai (unka charge, humara nahi).

## 6. Videos kaise daalein
- **Sabse sasta:** YouTube pe video **Unlisted** upload karo → link copy → Admin → Courses → lesson → Video me paste.
- Ya **Vimeo** (privacy: “Hide from Vimeo”, embed sirf apni domain pe) — piracy se zyada safe.
- Ya admin panel se seedha **video file upload** (Firebase Storage; 1 GB ~ ₹2/mahina storage + dekhne pe bandwidth charge).
Har video pe student ka mobile number watermark ki tarah ghoomta rehta hai, taaki recording share karne se roka ja sake.

## 7. Apna domain (jaise shrikarnichefacademy.in)
Firebase console → **Hosting → Add custom domain** → jo DNS records bataye wo domain provider (GoDaddy/Hostinger) me daalo.
24 ghante me SSL ke saath chalu ho jata hai. Uske baad Razorpay webhook URL bhi naye domain se update kar do.

## Admin login
- Address: `https://PROJECT_ID.web.app/#/admin`
- Username: `Omkarshing94`
- Password: `ADMIN_PASSWORD` secret wala
- Password badalna: Admin → **Staff & login → Change your password**
- Staff ko admin banana: wo pehle website pe student account banaye, phir Staff & login me unka email daalo.

## Email OTP (6-digit code)

Step-by-step: [EMAIL-OTP.md](EMAIL-OTP.md)

## Automatic call-back

Step-by-step: [AUTO-CALLBACK.md](AUTO-CALLBACK.md)
