# SafeCall: Devpost submission text

Copy each section into the matching field on the Devpost project page.
Replace `[LIVE LINK]` with your Vercel address before submitting.

---

## Project name

SafeCall

## Elevator pitch (short tagline)

A family safeword that AI voice clones cannot fake. It stops "your son is in jail, send money now" scam calls in under a minute, in Nepali, Hindi and English.

---

## Inspiration

In Nepal, almost every family has someone working abroad: a son in Dubai, a daughter in Qatar. Their parents at home hear their voices mostly over the phone.

Scammers have noticed. With three seconds of audio from a TikTok or a WhatsApp voice note, cheap AI tools can clone that voice. Then the call comes: _"Aamaa, I'm in jail. Send 2 lakh in ten minutes or they'll beat me."_ The number on screen is spoofed, the voice is perfect, and the mother has about 90 seconds before panic makes the decision for her.

Telling people to "listen carefully" no longer works, because the voice really is perfect. We wanted a check that doesn't depend on the voice at all.

## What it does

SafeCall changes the question from "does this sound like my son?" to "does the caller know what only my family knows?"

- **A family word that changes every day.** Every phone in the family works out the same word on its own, with no internet. A scammer can clone a voice, but cannot know today's word.
- **Private questions** that the family sets up together during calm times, such as the first dog's name. Never things that are on Facebook.
- **A big red button for the scary moment.** Sita taps "Getting a scary call?" and SafeCall walks her through it, one instruction per screen:
  1. Breathe. Ask the caller for today's family word.
  2. Ask one more private question.
  3. If they fail: "This call is likely a scam." It shows when Rajesh last checked in, then three numbered actions: hang up, call his real saved number, report the call.
- **Family check-ins** ("I'm safe") so a worried parent can see when everyone last checked in.
- **Lessons** on how voice cloning works, the red flags, and what real police never do, each shareable on WhatsApp.

It is built for Sita: 58, a basic Android phone, reading Nepali first, hands shaking. Big type, 56px buttons, full Nepali and Hindi, and the panic flow fits on one small screen with no scrolling. Everything works offline.

**Try it:** [LIVE LINK]/demo loads a sample family (all fictional) in a few seconds.

## How we built it

- **App:** React with TanStack Start, TypeScript and Tailwind CSS, as an installable Progressive Web App that works fully offline (Workbox service worker).
- **The family word:** each family has a 16-character secret key. Today's word is HMAC-SHA256(key, day number), mapped onto a list of 500 easy-to-say English, Nepali and Hindi words. Every phone computes it on its own, so the word itself is never sent anywhere, and hearing past words reveals nothing about tomorrow's.
- **Family sync:** Supabase (Postgres, anonymous sign-in, Row Level Security, Realtime). Check-ins, members, questions and "Warn my family" alerts are encrypted on the phone before sending, so the server only ever stores scrambled text. Invites are 12-character codes that work once, for 10 minutes. "Change family code" locks out a lost phone or removed member.
- **Privacy:** everything private is encrypted on the phone (AES-GCM 256 with the Web Crypto API). No accounts, no analytics, no voice recording. Strict security headers block third-party scripts.
- **Design system:** a single token file defines every colour, size and timing, with fixed colour meanings: red for danger, blue for the family word, green for safe. We checked it in a browser at 320px and 360px wide in all three languages: no text under 16px, contrast above WCAG AA everywhere, and no sideways scrolling even at 200% text size.
- **Languages:** every screen, button, error, toast and screen-reader label is translated, with Mukta and Noto Serif Devanagari and extra line height for Nepali and Hindi.
- **Tests:** 34 automated tests cover the word algorithm (checked against Node's crypto), encryption, two phones syncing through a stand-in server (join, check-ins, alerts, code changes, removal, offline catch-up), the panic flow screens, demo data and translation coverage. GitHub Actions runs lint, type checks, tests and a build on every push.

## Challenges we ran into

- **Choosing the word list was a safety problem, not a design problem.** Our first list contained _aama_ (mother), _lakh_, numbers and common first names. A crying scammer saying "Aamaa, send 2 lakh!" could have spoken the family word by accident. We removed every kinship word, money word, number, common name and scam-story word.
- **Time zones.** A mother in Kathmandu and a son in Dubai must see the same word at the same moment. Counting days from UTC means every phone in the family changes word together.
- **Fitting a crisis onto a small screen.** The panic flow had to fit a 360×640 phone with no scrolling, in Nepali, where sentences are longer. We cut every instruction to 12 words or fewer, moved the decision buttons into the thumb zone, and shrink long safewords like KANCHENJUNGA to fit on one line.

## Accomplishments that we're proud of

- The whole check takes under a minute and works in airplane mode.
- It never overclaims: the verdict says "likely a scam", and the check-in card says "last check-in, not live location".
- The About page shows an honest threat model: what SafeCall protects against, and what it does not.

## What we learned

The safest answer to a perfect voice clone is not better voice detection. It's a question the clone can't answer. We also learned how much design matters under stress: every extra word or scroll costs seconds that a panicking parent doesn't have.

## What's next for SafeCall

- Push notifications for reminders and family alerts when the app is closed.
- Review of the Nepali and Hindi text by native speakers.
- A home-screen widget showing today's family word.
- Testing with real families and community groups in Nepal.

## Built with

react, typescript, tanstack-start, tailwind-css, vite, workbox, pwa, indexeddb, web-crypto, supabase, postgresql, radix-ui, lucide, qrcode.react, vitest, lovable, claude

---

## Disclosure

The first version of the code was generated with Lovable; it was then reworked with Claude (by Anthropic) for code, design and translation, and reviewed by the team. All work was done during the hackathon, starting 29 November 2026. All demo data (the Sharma family, their questions and phone numbers) is fictional. No real personal data is used.

---

## 2-minute demo video script

Record on a phone, or in a browser's phone view at 360px wide. Speak slowly.

| Time      | On screen                                            | Say                                                                                                                                             |
| --------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 0:00–0:15 | Landing page                                         | "This is Sita. She's 58, in Kathmandu. Her son Rajesh works in Dubai. Scammers can now clone his voice from three seconds of TikTok."           |
| 0:15–0:25 | Tap **See how it works** (the demo loads)            | "SafeCall doesn't try to detect fake voices. It checks what the caller knows."                                                                  |
| 0:25–0:40 | Home: point at today's word and the family check-ins | "Every day, the family shares a secret word. Every phone works it out offline. Rajesh checked in an hour ago."                                  |
| 0:40–1:05 | Tap the red **Getting a scary call?** button. Step 1 | "The phone rings. Rajesh's voice is crying for money. Sita taps one button. Breathe, then ask for today's word." Tap **They could not say it**. |
| 1:05–1:20 | Step 2: the private question                         | "One more question only the family knows." Tap **They could not say it**.                                                                       |
| 1:20–1:40 | The verdict                                          | "This call is likely a scam. And Rajesh checked in from Dubai an hour ago. Three steps: hang up, call his real number, report it."              |
| 1:40–1:50 | Switch the language to नेपाली                         | "Every screen works in Nepali and Hindi."                                                                                                       |
| 1:50–2:00 | About page, threat model                             | "No accounts, no tracking, works offline, and honest about what it can't do. SafeCall: a family word that AI can't fake."                       |

## Test steps for judges (also in the app's "For judges" popup)

1. Open [LIVE LINK]/demo. The Sharma family loads.
2. Tap the red **Getting a scary call?** button.
3. Tap **They could not say it** twice.
4. See **This call is likely a scam**, plus Rajesh's last check-in from Dubai.
5. Optional: switch to नेपाली or हिन्दी, turn on airplane mode and try again, or read the threat model at `/about`.
