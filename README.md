# SafeCall

**Is it really your family calling?** When a call or message says a relative abroad is in trouble, SafeCall helps a parent check in under a minute, whether it's a cloned voice, a hacked WhatsApp or a fake embassy call. It checks what the caller _knows_, not how they _sound_.

Built for SafeSpace Hacks. Built in Nepal.

- **Live app:** https://safecall-henna.vercel.app (sample family: https://safecall-henna.vercel.app/demo)
- **Source:** https://github.com/Nikesh123-afk/Safecall

## The problem, for one real kind of person

Linda Carter is 67 and lives in Ohio. Her grandson Jake studies in London. Her phone rings, showing Jake's number (it is spoofed). She hears his voice crying: _"Grandma, I'm in jail, send $2,000 in 10 minutes."_ The voice was cloned from a 3-second TikTok clip.

The same call reaches families everywhere: a parent in Kathmandu whose son works in Dubai, a father in Mumbai, a grandmother in Manila. SafeCall works for any family with someone far away, in English, Nepali and Hindi.

Nobody can reliably tell a cloned voice by ear. SafeCall changes the test from **voice recognition** to **knowledge verification**:

1. **Today's family word.** It changes once a day at the same moment on every family phone (00:00 UTC: 7 PM the evening before in Ohio in winter, midnight in London, 5:45 AM in Nepal). Every phone works it out offline from a shared family key.
2. **Private vault questions.** These are set up during calm times. A scammer can't find the answers on social media.
3. **Last check-in.** "Jake checked in from London 1 hour ago." This breaks the panic.

## Try it in 10 seconds

Open https://safecall-henna.vercel.app. It goes straight into the app (there is no separate welcome or demo page): a phone without a family of its own gets the fictional Carter family. You are Linda, Jake (grandson) checked in 1 hour ago from London, Emily (daughter) 3 hours ago from Chicago, and the vault questions are filled in. Tap the red **"Scary call or message?"** button and step through the three-step check: **They couldn't**, then **Wrong**, shows the scam verdict; **They said it**, then **Correct**, shows "It's really them". To use SafeCall for real, tap **Set up my own family** at the bottom of the Family tab.

All demo data is synthetic. The demo family's phone numbers come from the ranges set aside for TV and films (UK 07700 900xxx, US 555-01xx), so tapping "Call" never rings a real person.

The demo is stored in `localStorage` (`userName`, `familySeed` = `carter01`, `familyMembers`, `vaultQuestions`, plus `userRole` and `userLastCheckIn` for Linda). It is kept apart from a real family's encrypted data. The sample family uses exactly the same screens as the real app, with no demo banner. It is per tab (`sessionStorage`) and is replaced the moment you finish setting up your own family. Visiting `/demo` resets it to a fresh state.

## Screens

| Route           | Purpose                                                                                                                                                                                                                                                                                                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`             | Opens the app (Home). A phone without a family of its own gets the fictional Carter family                                                                                                                                                                                                                                                                                                        |
| `/onboarding`   | 5 steps: welcome → name and role → create or join a circle → 3 vault questions → invite (QR code, or a one-time 12-character code when sync is on)                                                                                                                                                                                                                                                |
| `/home`         | Tab 1 · navy header, "Scary call or message?" button, today's word, family with an "I'm safe" pill                                                                                                                                                                                                                                                                                                |
| `/panic`        | Full-screen safety check, one instruction per screen, no scrolling on a 360×640 phone: ask the family word → ask a vault question → verdict with numbered actions. Exit asks before leaving                                                                                                                                                                                                       |
| `/safe-outcome` | The caller passed the check                                                                                                                                                                                                                                                                                                                                                                       |
| `/vault`        | From More · today's and tomorrow's word, edit questions (up to 5)                                                                                                                                                                                                                                                                                                                                 |
| `/family`       | Tab 2 · "I'm safe — tell my family", members and check-ins (tap one: call, mark safe, remove), invite, change family code, set up my own family                                                                                                                                                                                                                                                   |
| `/learn`        | 5 lessons in a swipe carousel with Previous/Next buttons: 4 real scams from the news (a cloned daughter's voice in Arizona, a grandson "in jail" in Canada, fake police on a Skype call in Noida, hacked WhatsApp accounts of Nepalis abroad), each with what the scammer said, what happened, a link to the news report, how to spot it and what to do; then 3 rules. Each shareable on WhatsApp |
| `/more`         | Tab 4 · vault, report, help, about, language, daily check-in reminder                                                                                                                                                                                                                                                                                                                             |
| `/report`       | Ready-made report to copy or email, emergency numbers (US, UK, India, Nepal) and official report sites by country                                                                                                                                                                                                                                                                                 |
| `/about`        | From More · sources, privacy, threat model, limitations, credits                                                                                                                                                                                                                                                                                                                                  |
| `/help`         | From More · answers to common questions: forgotten word, lost phone, privacy                                                                                                                                                                                                                                                                                                                      |
| `/account`      | Optional email + password account to get the family back on a new phone (only when sync is on)                                                                                                                                                                                                                                                                                                    |
| `/demo`         | Resets the fictional Carter family and opens Home                                                                                                                                                                                                                                                                                                                                                 |

The whole app is in English, नेपाली and हिन्दी (`src/locales/*.json`). A test makes sure every string exists in all three languages.

## Project structure

```text
src/
├── routes/                     # One file per URL (TanStack file-based routing)
├── features/                   # Domain code, grouped by what it does
│   ├── family/
│   │   ├── store.tsx           # App state: family, vault, check-ins, sync (useStore)
│   │   ├── types.ts            # Member, Role, VaultItem, Circle
│   │   ├── sync.ts             # Optional Supabase sync, encrypted on the phone
│   │   ├── account.ts          # Optional email + password account and family backup
│   │   ├── demo-storage.ts     # The made-up Carter demo family
│   │   └── components/         # MemberRow, InviteCard, AddMemberForm, ChangeCode, …
│   ├── onboarding/
│   │   ├── use-onboarding.ts   # The 5-step setup wizard: state and rules
│   │   ├── steps/              # One component per step: welcome → profile → family → questions → done
│   │   └── components/         # StepTitle, StepForm, NavButtons, RuleCard
│   ├── panic/
│   │   ├── use-panic-flow.ts   # The 3-step safety check: state and rules
│   │   ├── steps/              # word → question → verdict
│   │   └── components/         # FlowBar, StepLayout, Decisions, BreathCircle
│   ├── security/
│   │   ├── safeword.ts         # Daily family word (HMAC-SHA256)
│   │   ├── daily-questions.ts  # Today's 5 SafeCall questions
│   │   ├── words.ts            # The 500-word pool (order is part of the algorithm)
│   │   ├── sha256.ts           # SHA-256 / HMAC, offline
│   │   ├── vault-crypto.ts     # AES-GCM vault encryption
│   │   ├── use-safeword.ts     # Hooks: useSafeword, useDailyQuestions
│   │   └── components/         # SafewordCard, DailyQuestionsCard, SecretReveal
│   └── emergency/
│       └── components/         # EmergencyNumbers: emergency numbers by country
├── components/
│   ├── layout/                 # AppShell, TopBar, BottomNav, DeviceFrame (iPhone frame), offline banner
│   └── ui/                     # Generic building blocks: Button, Card, Message, Toast…
├── hooks/                      # App-wide hooks: usePageTitle, useOnline
├── lib/                        # Helpers: i18n, IndexedDB, SEO, PWA, error pages
├── locales/                    # English, Nepali and Hindi text
├── styles/                     # Tailwind entry and design tokens
├── test/                       # Vitest unit, component and flow tests
├── routeTree.gen.ts            # Generated by TanStack; never edit by hand
└── router.tsx, start.ts, server.ts   # TanStack Start entry points

public/                         # PWA icons, manifest and static files
supabase/migrations/            # 001: family sync schema and row-level security; 002: optional accounts
docs/                           # Devpost submission text, demo video script and judge test steps
.github/workflows/ci.yml        # Lint, test and build on every push
```

Where new code goes:

- **A new screen:** a file in `src/routes/`. Keep it to layout and wiring; move logic into a feature. A multi-step flow gets a `use-<flow>.ts` hook for its state and rules, plus one component per step (see `features/onboarding` and `features/panic`).
- **Logic or UI that belongs to one domain** (family, security, emergency): `src/features/<domain>/`. Logic and hooks sit in the feature folder; its components go in `components/`, and a multi-step flow's steps in `steps/`.
- **UI used by many screens with no domain knowledge:** `src/components/ui/` (building blocks) or `src/components/layout/` (the app frame).
- **File names:** kebab-case (`safeword-card.tsx`); components inside are PascalCase (`SafewordCard`). Import with the `@/` alias, never `../../`.

## How SafeCall meets the judging criteria

| Criterion                      | Where to look                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Safety benefit**             | A named user (Linda, 67) and a named moment (a cloned voice demanding $2,000). The check moves from "does it sound like him?" to "does the caller know our word?", which a cloned voice or a hacked WhatsApp account doesn't reveal. The word stays hidden until tapped, and a caller who asks Linda for the word is treated as a scam. The verdict tells her what to do, in order: hang up, call the real number, report |
| **Practical functionality**    | `/demo` works in seconds. The whole panic flow works offline. 52 automated tests cover the safeword algorithm, the daily questions, encryption, two-phone sync, the panic flow, the hide/show eye button, the Help page, demo data and translations                                                                                                                                                                       |
| **Trust & responsible design** | No account needed (an optional email account only brings the family back on a new phone), no analytics, no voice recording, vault encrypted on the phone, strict security headers. `/about` shows the threat model as "Protects against / Does not protect against", plus honest limitations. The verdict says "likely a scam" and "last check-in, not live location" rather than overclaiming                            |
| **Clarity & UX**               | Built for an older, stressed user: big type (16px minimum in the app), 56px buttons, one instruction per panic screen in under 12 words, full Nepali and Hindi, works at 200% text size. Details below                                                                                                                                                                                                                    |

## Design and accessibility

- **A mobile app on every screen size:** every page, the welcome screen included, is a phone-width app screen. On a laptop, tablet or projector the app runs inside a life-size iPhone 18 Pro Max (440×956 screen, Dynamic Island, status bar and home indicator), scaled to fit the window; it scrolls inside the phone and dialogs open inside it, so judges see exactly what a phone shows. On a phone, Home shows how to add SafeCall to the home screen (the install button on Android, Share → **Add to Home Screen** on iPhone), so it opens full screen with no browser bar, like an installed app.
- **One design system** (`src/styles/design-tokens.css`): every colour, size, radius, shadow and timing is a token. Colour meaning is fixed: red = danger, blue = trust/safeword, green = safe, amber = caution. Status is never shown by colour alone; there is always an icon and a word.
- **Checked in a browser at 320 and 360px wide, in all three languages:** no app text under 16px, buttons at least 56px tall, tap targets at least 48px, WCAG AA contrast on every text element (body text 14:1), no sideways scrolling even at 200% text size, one h1 per page, no console errors.
- **Panic flow:** fits a 360×640 screen (and 320×640) without scrolling. Decision buttons sit in the bottom 40% for one-handed use, with a short vibration on each tap. The word and the backup answer sit behind a Show/Hide eye button: hidden by default, hidden again after 10 seconds, and hidden when the phone locks or the app goes to the background.
- **Fonts:** Inter for English and Noto Sans Devanagari for Nepali and Hindi, bundled with the app (no Google Fonts), so they work offline. Only the weights used (400, 600, 700) are included.
- **Nepali and Hindi:** Noto Sans Devanagari, 15% taller lines, never letter-spaced. Page titles, buttons, errors, toasts and screen-reader labels are all translated.
- **Motion:** only the panic button pulses. Everything respects "reduce motion".
- **States:** loading skeletons, friendly empty states with one action, plain-language errors, an offline banner ("your family word still works"), and toasts that screen readers announce.

## How it works

- **Safeword:** `wordForDay(key, day)` in `src/features/security/safeword.ts`: `HMAC-SHA256(key = family key, message = UTC day number)`, first 4 bytes mod 500. HMAC means that hearing any number of past words reveals nothing about the key or tomorrow's word. The family key is 16 random characters (about 79 bits). SHA-256/HMAC is implemented in `src/features/security/sha256.ts` so it runs instantly and offline; it is tested against Node's crypto. Home, Panic and Vault all read the word through one hook, `useSafeword()`. For 2 hours after the switch, the panic screen also shows yesterday's word.
- **Word pool:** 500 easy-to-say English and transliterated Nepali/Hindi words (`src/features/security/words.ts`). Words a scammer would say anyway are left out on purpose: kinship words like _aama_, money words like _lakh_, numbers, common first names, and words from typical scam stories like _bus_. A crying "Aamaa, send 2 lakh!" can never match the safeword by accident.
- **Vault encryption:** AES-GCM 256 using the Web Crypto API. The key comes from the family key through PBKDF2-SHA256 with 150,000 iterations (`src/features/security/vault-crypto.ts`).
- **Storage:** IndexedDB on the device, with a localStorage fallback.
- **Family sync (optional):** Supabase (Postgres, anonymous sign-in, Row Level Security, Realtime), in `src/features/family/sync.ts` and `supabase/migrations/001_init.sql`. Names, roles, numbers, questions, answers and alerts are AES-256-GCM encrypted on the phone before sending; the server never sees the family key or the words. Joining uses a 12-character invite code that works once, for 10 minutes. "Change family code" locks the new key with the old one on the circle row, which only current members can read, so remaining phones switch automatically and removed ones are locked out. Without the two `VITE_SUPABASE_*` variables the app runs fully offline, each phone on its own.
- **Accounts (optional):** email + password through Supabase Auth, in `src/features/family/account.ts` and `supabase/migrations/002_accounts.sql`. Creating an account moves the phone's anonymous membership onto it; logging in on a new phone brings the family back. The account's backup holds the family key locked with a random account key, which is itself locked with a secret derived from the password, so the database never stores the family key readable. Everything else in SafeCall works without an account.
- **Offline:** A Workbox service worker precaches all app code, and every screen is cached on first visit. The panic flow works in airplane mode.
- **Security headers:** strict CSP (no third-party scripts), HSTS, `nosniff`, `no-referrer`, and a Permissions-Policy that blocks the camera, microphone and location (`src/server.ts`).
- **Privacy:** no account needed, no analytics, no trackers, no ads, and no voice recording.

## Threat model and limitations

SafeCall protects against opportunistic voice-clone scammers, hacked WhatsApp or Facebook accounts asking for money, and call-center fraud rings. It does **not** protect against real-time video deepfakes by well-funded attackers, family members being physically forced to cooperate, or compromised phones.

Honest limitations (also shown in the app on `/about`):

- Both parent and child need to set it up, and the person receiving the call has to actually use it.
- SafeCall does not listen to calls and cannot detect fake voices.
- A random guess matches the word about 1 time in 500, so SafeCall always asks a private question too.
- Anyone who sees the family code or its QR code can work out every future word. "Change family code" locks them out.
- Similar apps exist (for example Trust Onion, with rotating codewords). SafeCall's focus is the guided panic script, families split across time zones, English, Nepali and Hindi, and no app store.
- Check-ins sync between phones only when the app is built with Supabase configured. The server can see which anonymous phones share a circle and when they check in, but nothing else.
- Daily reminders are shown by the browser only while SafeCall is open or in the background; some phones stop them when the app is closed.
- The vault is encrypted, but the family key is stored on the same phone. Anyone who unlocks the phone can read the vault.
- The statistics are estimates from public reports. Nepali and Hindi text was machine-assisted, and review by native speakers is welcome.

## Before submitting

- Source code: https://github.com/Nikesh123-afk/Safecall (set in `src/lib/links.ts`, used by the footer).
- The share card (`public/og-image.png`) gets an absolute URL automatically on whatever domain serves the site.
- Live site: https://safecall-henna.vercel.app (Vercel project `safecall`).
- Optional: turn on family sync and accounts (see below). Without them, every feature except sync between phones and `/account` works fully offline.
- Open https://safecall-henna.vercel.app/demo on a real phone and run the judge test steps in `docs/DEVPOST.md` once.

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
3. **SQL editor:** paste `supabase/migrations/001_init.sql` and run it, then `supabase/migrations/002_accounts.sql` (optional accounts).
   For a demo, turn off **Authentication → Sign In / Providers → Email → Confirm email**, so a new account works at once. With it on, people confirm by email first and then log in.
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

React, TanStack Start/Router, Tailwind CSS, Radix UI, Lucide icons, qrcode.react, Workbox (vite-plugin-pwa), Supabase. Fonts: Inter and Noto Sans Devanagari (via Fontsource, SIL Open Font License). Research sources are linked on `/about`.

**AI tools used:** the first version of the code was generated with **Lovable**, then the Lovable tooling was removed and the app was reworked with **Claude** (Anthropic) for code, design and translation. Everything was reviewed by humans. All work was done during the hackathon, starting 29 November 2026 (see the commit history).

License: [MIT](LICENSE).
