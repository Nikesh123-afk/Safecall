# SafeCall

**Your family's voice is no longer proof.** SafeCall protects South Asian families from AI voice-clone scam calls. It checks what the caller *knows*, not how they *sound*.

Built for SafeSpace Hacks. Built in Nepal 🇳🇵.

## The problem, for one real kind of person

Sita Sharma is 58 and lives in Kathmandu. Her son Rajesh works in Dubai. Her phone rings, showing Rajesh's number (it is spoofed). She hears his voice crying: *"Aamaa, I'm in jail, send Rs 2 lakh in 10 minutes."* The voice was cloned from a 3-second TikTok clip.

Nobody can reliably tell a cloned voice by ear. SafeCall changes the test from **voice recognition** to **knowledge verification**:

1. **Today's family word.** It changes once a day at the same moment on every family phone (00:00 UTC, which is 5:45 AM in Nepal and 4:00 AM in Dubai). Every phone works it out offline from a shared family key.
2. **Private vault questions.** These are set up during calm times. A scammer can't find the answers on social media.
3. **Last check-in.** "Rajesh checked in from Dubai 1 hour ago." This breaks the panic.

## Try it in 10 seconds

Open **`/demo`**. It instantly loads the Sharma family and takes you to `/home`: you are Sita, Rajesh (son) checked in 1 hour ago from Dubai, Priya (daughter) 3 hours ago, and the vault questions are filled in. Then tap the red **"I'm getting a scary call RIGHT NOW"** button and step through the three-step check.

The demo is stored in `localStorage` (`userName`, `familySeed` = `sharma01`, `familyMembers`, `vaultQuestions`, plus `userRole` and `userLastCheckIn` for Sita). It is kept apart from a real family's encrypted data, survives reloads, and a "DEMO MODE — no real data stored" banner stays at the top of every screen. Visiting `/demo` again resets it. **Exit demo** deletes every demo key.

On a desktop screen, a **For judges** button in the bottom-right corner opens the same quick guide: the demo, the test scenario, the threat model and the source code. Phones never show it.

## Screens

| Route | Purpose |
| --- | --- |
| `/` | Landing page, impact stats, how it works |
| `/onboarding` | 5 steps: welcome → name and role → create or join a circle → 3 vault questions → invite (QR code + 6-digit code) |
| `/home` | Panic button, today's word, family check-ins, "I'm safe" button |
| `/panic` | 3 steps, one action per screen: breathe and ask the word → vault question → verdict |
| `/safe-outcome` | The caller passed the check |
| `/vault` | Today's and tomorrow's word, edit questions (up to 5) |
| `/family` | Members, check-ins, real phone numbers, invite, remove (with confirmation) |
| `/learn` | 3 swipeable lessons, shareable on WhatsApp |
| `/report` | Pre-filled email report to Nepal Police Cyber Bureau |
| `/about` | Sources, privacy, threat model, limitations, credits |

The whole app is in English, नेपाली and हिन्दी (`src/locales/*.json`). A test makes sure every string exists in all three languages.

## How it works

- **Safeword:** `getTodaysSafeword(seed, pool)` in `src/lib/safeword.ts`. It hashes `seed + ":" + UTC day number` with a 31x string hash and picks `pool[|hash| % 500]`. Home, Panic and Vault all read it through one hook, `useSafeword()`. It needs no network and no server.
- **Word pool:** 500 easy-to-say English and transliterated Nepali/Hindi words (`src/lib/words.ts`). Words a scammer would say anyway are left out on purpose: kinship words like *aama*, money words like *lakh*, numbers, common first names, and words from typical scam stories like *bus*. A crying "Aamaa, send 2 lakh!" can never match the safeword by accident.
- **Vault encryption:** AES-GCM 256 using the Web Crypto API. The key comes from the family key through PBKDF2-SHA256 with 150,000 iterations (`src/lib/vault-crypto.ts`).
- **Storage:** IndexedDB on the device, with a localStorage fallback. No server.
- **Offline:** A Workbox service worker precaches all app code, and every screen is cached on first visit. The panic flow works in airplane mode.
- **Security headers:** strict CSP (no third-party scripts), HSTS, `nosniff`, `no-referrer`, and a Permissions-Policy that blocks the camera, microphone and location (`src/server.ts`).
- **Privacy:** no accounts, no analytics, no trackers, no ads, and no voice recording.

## Threat model and limitations

SafeCall protects against opportunistic voice-clone scammers and call-center fraud rings. It does **not** protect against real-time video deepfakes by well-funded attackers, family members being physically forced to cooperate, or compromised phones.

Honest limitations (also shown in the app on `/about`):

- Both parent and child need to set it up, and the person receiving the call has to actually use it.
- SafeCall does not listen to calls and cannot detect fake voices.
- Check-ins do **not** sync between phones yet. Each phone keeps its own list. Encrypted cross-device sync is the next milestone.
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

## Deploy

The build detects the host by itself, so no config file is needed.

**Vercel (recommended, free):**
1. Sign in at [vercel.com](https://vercel.com) with GitHub and choose **Add New → Project**.
2. Import this repository. Vercel detects the settings: install `pnpm install`, build `pnpm build`.
3. Click **Deploy**. Each push to `main` redeploys automatically.

**Netlify or Cloudflare** work the same way: import the repo and use `pnpm build`.

**Any server with Node.js:** run `pnpm build`, then `pnpm start` (set `PORT` to change the port). Serve it over HTTPS: offline mode and the install prompt need it.

## Credits

React, TanStack Start/Router, Tailwind CSS, Radix UI, Lucide icons, qrcode.react, Workbox (vite-plugin-pwa). Fonts: Inter and Noto Sans Devanagari. Built with AI assistance (Claude) and reviewed by humans. Research sources are linked on `/about`.
