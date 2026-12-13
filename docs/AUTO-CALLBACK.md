# Automatic call-back (1 minute mein call)

Website ke "Get a call in 1 minute" form mein visitor naam aur mobile number bharta hai. Uske lagbhag 1 minute ke andar OmniDimension ka AI voice assistant (Hinglish) usko call karta hai.

Assistant kya batata hai:
- Courses aur fees, jo website ke live data se aate hain. Admin mein fees badloge to call mein bhi turant badal jayegi.
- Free demo lesson.
- Join karne ka tareeka.
- Koi sawaal na aata ho to academy ka number bata deta hai.

## Suraksha
- Call sirf subah 9 se raat 9 baje (India time) ke beech jaati hai. Raat ko form aaye to call agli subah 9 baje apne aap jaati hai (dekho neeche).
- Ek number par 6 ghante mein ek hi call jaati hai.
- Ek IP se din mein 3 se zyada call nahi jaati.
- Poore din mein 20 se zyada call nahi jaati (`CALLBACK_DAILY_LIMIT`).
- Call tabhi jaati hai jab website par asli enquiry bani ho. Enquiry 10 minute se purani na ho, aur number Indian mobile ho.
- Admin → Enquiries mein har enquiry ke saath "AI call placed" ya call na hone ki wajah likhi hoti hai.
- Admin → Website → Payments box mein ise chalu ya band kar sakte ho.

## Subah ki call aur dobara koshish (apne aap)
Cloudflare Worker har 5 minute mein ek chhota kaam chalata hai (`wrangler.toml` → `[triggers]`):
- **Raat ki enquiry:** enquiry par "AI will call at 9:00 am" likha aata hai, aur subah 9 baje call jaati hai. Ek baar mein 3 call, baaki 5-5 minute baad.
- **Call ka result:** call ke kuch minute baad OmniDimension se result padha jaata hai. Admin → Enquiries mein dikhta hai, jaise "AI call answered (1:27)".
- **Phone nahi uthaya / busy / voicemail:** 30 minute baad dobara call jaati hai. Raat 9 ke baad ho to agli subah 9 baje. Ek enquiry par zyada se zyada 3 call (`CALLBACK_MAX_TRIES`), phir "call manually" likha aata hai.
- **Call service mein chhoti gadbad:** 15 minute baad dobara koshish. API key galat ho ya balance khatam ho to dobara koshish nahi hoti; wajah enquiry par likhi aati hai.
- **Admin ne "Contacted" mark kar diya:** AI phir call nahi karta. Call-back band ho tab bhi nahi.
- **Limit:** din ki limit (20) bhar gayi ho to call agle din subah jaati hai. 2 din se purani enquiry par phir call nahi jaati.
- **Admin ka "AI call now":** iska result bhi dikhta hai, par iske liye AI apne aap dobara call nahi karta.

Har call OmniDimension balance se paise leti hai. Isliye dobara koshish ki ginti aur din ki limit dono rakhi gayi hain.

## Setup (ek baar)
1. https://omnidim.io/api-management par **API key** banao.
2. GitHub repo → Settings → Secrets and variables → Actions → New repository secret:
   - Name: `OMNI_API_KEY`
   - Value: wo key
3. Agent khud banta hai: pehli call par server API key wale OmniDimension account mein **Shri Karni Chef Academy - Website Call Back (Hinglish)** naam ka agent dhoondhta hai, na mile to bana deta hai, aur uska id yaad rakhta hai. Key badal kar dusre account ki daalo to wahan bhi apne aap ban jayega. Koi khaas agent hi chalana ho to GitHub **Variables** mein `OMNI_AGENT_ID` daalo.
4. **Deploy website** workflow chalao. Summary mein "Automatic call-back is ON" aayega.
5. OmniDimension mein balance rakho: https://omnidim.io/billing. Ek call lagbhag 2–3 minute ki hoti hai, aur rate lagbhag $0.063 per minute hai, phone line ka kharcha alag.

Code: `otp-worker/worker.js` (`/callback`). Test: `node tests/callback.mjs` (emulators aur `npm run dev --prefix otp-worker` chalu hone chahiye).
