# Automatic call-back (1 minute mein call)

Website ke "Get a call in 1 minute" form mein visitor naam aur mobile number bharta hai. Uske lagbhag 1 minute ke andar OmniDimension ka AI voice assistant (Hinglish) usko call karta hai.

Assistant kya batata hai:
- Courses aur fees, jo website ke live data se aate hain. Admin mein fees badloge to call mein bhi turant badal jayegi.
- Free demo lesson.
- Join karne ka tareeka.
- Koi sawaal na aata ho to academy ka number bata deta hai.

## Suraksha
- Call sirf subah 9 se raat 9 baje (India time) ke beech jaati hai. Raat ko form aaye to enquiry par "after hours: call manually" likha aata hai.
- Ek number par 6 ghante mein ek hi call jaati hai.
- Ek IP se din mein 3 se zyada call nahi jaati.
- Poore din mein 20 se zyada call nahi jaati (`CALLBACK_DAILY_LIMIT`).
- Call tabhi jaati hai jab website par asli enquiry bani ho. Enquiry 10 minute se purani na ho, aur number Indian mobile ho.
- Admin → Enquiries mein har enquiry ke saath "AI call placed" ya call na hone ki wajah likhi hoti hai.
- Admin → Website → Payments box mein ise chalu ya band kar sakte ho.

## Setup (ek baar)
1. https://omnidim.io/api-management par **API key** banao.
2. GitHub repo → Settings → Secrets and variables → Actions → New repository secret:
   - Name: `OMNI_API_KEY`
   - Value: wo key
3. Agent khud banta hai: pehli call par server API key wale OmniDimension account mein **Shri Karni Chef Academy - Website Call Back (Hinglish)** naam ka agent dhoondhta hai, na mile to bana deta hai, aur uska id yaad rakhta hai. Key badal kar dusre account ki daalo to wahan bhi apne aap ban jayega. Koi khaas agent hi chalana ho to GitHub **Variables** mein `OMNI_AGENT_ID` daalo.
4. **Deploy website** workflow chalao. Summary mein "Automatic call-back is ON" aayega.
5. OmniDimension mein balance rakho: https://omnidim.io/billing. Ek call lagbhag 2–3 minute ki hoti hai, aur rate lagbhag $0.063 per minute hai, phone line ka kharcha alag.

Code: `otp-worker/worker.js` (`/callback`). Test: `node tests/callback.mjs` (emulators aur `npm run dev --prefix otp-worker` chalu hone chahiye).
