# SafeCall

**Your family's voice is no longer proof.** SafeCall protects South Asian families from AI voice-clone scam calls. It checks what the caller _knows_, not how they _sound_.

Built for SafeSpace Hacks. Built in Nepal.

- **Live demo:** _add your Vercel link here_ → open `/demo`
- **Source:** https://github.com/Nikesh123-afk/Safecall

## The problem, for one real kind of person

Sita Sharma is 58 and lives in Kathmandu. Her son Rajesh works in Dubai. Her phone rings, showing Rajesh's number (it is spoofed). She hears his voice crying: _"Aamaa, I'm in jail, send Rs 2 lakh in 10 minutes."_ The voice was cloned from a 3-second TikTok clip.

Nobody can reliably tell a cloned voice by ear. SafeCall changes the test from **voice recognition** to **knowledge verification**:

1. **Today's family word.** It changes once a day at the same moment on every family phone (00:00 UTC, which is 5:45 AM in Nepal and 4:00 AM in Dubai). Every phone works it out offline from a shared family key.
2. **Private vault questions.** These are set up during calm times. A scammer can't find the answers on social media.
3. **Last check-in.** "Rajesh checked in from Dubai 1 hour ago." This breaks the panic.

## Try it in 10 seconds

Open **`/demo`**. It instantly loads the Sharma family and takes you to `/home`: you are Sita, Rajesh (son) checked in 1 hour ago from Dubai, Priya (daughter) 3 hours ago, and the vault questions are filled in. Then tap the red **"Getting a scary call?"** button and step through the three-step check: tap **"They could not say it"** twice to see the scam verdict, or **"They said it correctly"** to see the safe outcome.

All demo data is synthetic. The demo family's phone numbers are all-zero numbers, so tapping "Call" never rings a real person. The Report page shows a warning in demo mode, because its buttons contact the real Nepal Police.

The demo is stored in `localStorage` (`userName`, `familySeed` = `sharma01`, `familyMembers`, `vaultQuestions`, plus `userRole` and `userLastCheckIn` for Sita). It is kept apart from a real family's encrypted data, survives reloads, and a "DEMO MODE — no real data stored" banner stays at the top of every screen. Visiting `/demo` again resets it. **Exit demo** deletes every demo key.

On a desktop screen, a **For judges** button in the bottom-right corner opens the same quick guide: the demo, the test scenario, the threat model and the source code. Phones never show it.

## Screens

| Route           | Purpose                                                                                                                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`             | Landing page, impact stats, how it works                                                                                                                                                    |
| `/onboarding`   | 5 steps: welcome → name and role → create or join a circle → 3 vault questions → invite (QR code + 6-digit code)                                                                            |
| `/home`         | Panic button, today's word, family check-ins, "I'm safe" button                                                                                                                             |
| `/panic`        | Full-screen safety check, one instruction per screen, no scrolling on a 360×640 phone: ask the family word → ask a vault question → verdict with numbered actions. Exit asks before leaving |
| `/safe-outcome` | The caller passed the check                                                                                                                                                                 |
| `/vault`        | Today's and tomorrow's word, edit questions (up to 5)                                                                                                                                       |
| `/family`       | Members, check-ins, real phone numbers, invite, remove (with confirmation)                                                                                                                  |
| `/learn`        | 3 lessons in a swipe carousel with Previous/Next buttons, each shareable on WhatsApp                                                                                                        |
| `/report`       | Pre-filled email report to Nepal Police Cyber Bureau                                                                                                                                        |
| `/about`        | Sources, privacy, threat model, limitations, credits                                                                                                                                        |

The whole app is in English, नेपाली and हिन्दी (`src/locales/*.json`). A test makes sure every string exists in all three languages.

## How SafeCall meets the judging criteria

| Criterion                      | Where to look                                                                                                                                                                                                                                                                                                     |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Safety benefit**             | A named user (Sita, 58) and a named moment (a cloned voice demanding Rs 2 lakh). The check moves from "does it sound like him?" to "does the caller know our word?", which a voice clone cannot fake. The verdict tells her what to do, in order: hang up, call the real number, report                           |
| **Practical functionality**    | `/demo` works in seconds. The whole panic flow works offline. 18 automated tests cover the safeword algorithm, encryption, demo data and translations                                                                                                                                                             |
| **Trust & responsible design** | No accounts, no analytics, no voice recording, vault encrypted on the phone, strict security headers. `/about` shows the threat model as "Protects against / Does not protect against", plus honest limitations. The verdict says "likely a scam" and "last check-in, not live location" rather than overclaiming |
| **Clarity & UX**               | Built for an older, stressed user: big type (16px minimum), 56px buttons, one instruction per panic screen in under 12 words, full Nepali and Hindi, works at 200% text size. Details below                                                                                                                       |

## Design and accessibility

- **One design system** (`src/design-tokens.css`): every colour, size, radius, shadow and timing is a token. Colour meaning is fixed: red = danger, blue = trust/safeword, green = safe, amber = caution. Status is never shown by colour alone; there is always an icon and a word.
- **Checked in a browser at 320 and 360px wide, in all three languages:** no text under 16px, buttons at least 56px tall, tap targets at least 48px, WCAG AA contrast on every text element (body text 14:1), no sideways scrolling even at 200% text size, one h1 per page, no console errors.
- **Panic flow:** fits a 360×640 screen (and 320×640) without scrolling. Decision buttons sit in the bottom 40% for one-handed use, with a short vibration on each tap and a "Hide word" eye toggle.
- **Nepali and Hindi:** Mukta (body) and Noto Serif Devanagari (headings), 15% taller lines, never letter-spaced. Page titles, buttons, errors, toasts and screen-reader labels are all translated.
- **Motion:** only the panic button pulses. Everything respects "reduce motion".
- **States:** loading skeletons, friendly empty states with one action, plain-language errors, an offline banner ("your family word still works"), and toasts that screen readers announce.

## How it works

- **Safeword:** `wordForDay(key, day)` in `src/lib/safeword.ts`: `HMAC-SHA256(key = family key, message = UTC day number)`, first 4 bytes mod 500. HMAC means that hearing any number of past words reveals nothing about the key or tomorrow's word. The family key is 16 random characters (about 79 bits). SHA-256/HMAC is implemented in `src/lib/sha256.ts` so it runs instantly and offline; it is tested against Node's crypto. Home, Panic and Vault all read the word through one hook, `useSafeword()`. For 2 hours after the switch, the panic screen also shows yesterday's word.
- **Word pool:** 500 easy-to-say English and transliterated Nepali/Hindi words (`src/lib/words.ts`). Words a scammer would say anyway are left out on purpose: kinship words like _aama_, money words like _lakh_, numbers, common first names, and words from typical scam stories like _bus_. A crying "Aamaa, send 2 lakh!" can never match the safeword by accident.
- **Vault encryption:** AES-GCM 256 using the Web Crypto API. The key comes from the family key through PBKDF2-SHA256 with 150,000 iterations (`src/lib/vault-crypto.ts`).
- **Storage:** IndexedDB on the device, with a localStorage fallback.
- **Family sync (optional):** Supabase (Postgres, anonymous sign-in, Row Level Security, Realtime), in `src/lib/sync.ts` and `supabase/migrations/001_init.sql`. Names, roles, numbers, questions, answers and alerts are AES-256-GCM encrypted on the phone before sending; the server never sees the family key or the words. Joining uses a 12-character invite code that works once, for 10 minutes. "Change family code" locks the new key with the old one on the circle row, which only current members can read, so remaining phones switch automatically and removed ones are locked out. Without the two `VITE_SUPABASE_*` variables the app runs fully offline, each phone on its own.
- **Offline:** A Workbox service worker precaches all app code, and every screen is cached on first visit. The panic flow works in airplane mode.
- **Security headers:** strict CSP (no third-party scripts), HSTS, `nosniff`, `no-referrer`, and a Permissions-Policy that blocks the camera, microphone and location (`src/server.ts`).
- **Privacy:** no accounts, no analytics, no trackers, no ads, and no voice recording.

## Threat model and limitations

SafeCall protects against opportunistic voice-clone scammers and call-center fraud rings. It does **not** protect against real-time video deepfakes by well-funded attackers, family members being physically forced to cooperate, or compromised phones.

Honest limitations (also shown in the app on `/about`):

- Both parent and child need to set it up, and the person receiving the call has to actually use it.
- SafeCall does not listen to calls and cannot detect fake voices.
- Check-ins sync between phones only when the app is built with Supabase configured. The server can see which anonymous phones share a circle and when they check in, but nothing else.
- Daily reminders are shown by the browser only while SafeCall is open or in the background; some phones stop them when the app is closed.
- The vault is encrypted, but the family key is stored on the same phone. Anyone who unlocks the phone can read the vault.
- The statistics are estimates from public reports. Nepali and Hindi text was machine-assisted, and review by native speakers is welcome.

## Before submitting

- Source code: https://github.com/Nikesh123-afk/Safecall (set in `src/lib/links.ts`, used by the footer and the For judges popup).
- The share card (`public/og-image.png`) gets an absolute URL automatically on whatever domain serves the site.

## Development

Needs Node.js 22+ and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm dev           # local dev server
pnpm test          # safeword, crypto, demo data, translation coverage, routing
pnpm lint
pnpm build         # production build
pnpm start         # run the production build on http://localhost:3000
```

### Turn on family sync (Supabase, free tier)

1. Create a project at [supabase.com](https://supabase.com).
2. **Authentication → Sign In / Providers:** turn on **Anonymous sign-ins**. Under **Attack Protection**, turn on CAPTCHA if you can.
3. **SQL editor:** paste `supabase/migrations/001_init.sql` and run it.
4. **Project Settings → API:** copy the Project URL and the `anon` public key into `.env.local` (see `.env.example`), and into your host's environment variables. Never use the `service_role` key in the app.
5. Rebuild. Two phones can now create and join a circle and see each other's check-ins live.

## Deploy

The build detects the host by itself, so no config file is needed.

**Vercel (recommended, free):**

1. Sign in at [vercel.com](https://vercel.com) with GitHub and choose **Add New → Project**.
2. Import this repository. Vercel detects the settings: install `pnpm install`, build `pnpm build`.
3. Optional: under **Environment Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to turn on family sync.
4. Click **Deploy**. Each push to `main` redeploys automatically.

**Netlify or Cloudflare** work the same way: import the repo and use `pnpm build`.

**Any server with Node.js:** run `pnpm build`, then `pnpm start` (set `PORT` to change the port). Serve it over HTTPS: offline mode and the install prompt need it.

## Credits

React, TanStack Start/Router, Tailwind CSS, Radix UI, Lucide icons, qrcode.react, Workbox (vite-plugin-pwa), Supabase. Fonts: Atkinson Hyperlegible Next (made for low vision), Mukta, Fraunces and Noto Serif Devanagari. Research sources are linked on `/about`.

**AI tools used:** the first version of the code was generated with **Lovable**, then the Lovable tooling was removed and the app was reworked with **Claude** (Anthropic) for code, design and translation. Everything was reviewed by humans. All work was done during the hackathon, starting 29 November 2026 (see the commit history).

License: [MIT](LICENSE).
