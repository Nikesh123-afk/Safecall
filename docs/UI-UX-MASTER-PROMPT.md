# SafeCall / echoguard — Advanced UI & UX Master Prompt (all devices)

**How to use this file.** Part 1 is the verified audit of the repo as it stands. Part 2 is the
master prompt: paste the whole fenced block into your coding agent (Claude Code, Cursor, Codex)
with this repo open. It is written as a gated, multi-phase brief — the agent must confirm the
diagnosis and get the plan approved before it writes code. Part 3 is reference data the prompt
refers to (device matrix, token inventory, measured budgets) so the agent never has to guess.

Everything in Part 1 and Part 3 was read out of the repo on 2026-11-29, not assumed.

---

# PART 1 — AUDIT FINDINGS

## What is already right (do not "fix" these)

- `src/design-tokens.css` is a real single source of truth. Tailwind's palette, type scale,
  weights, radii and shadows are set to `initial`, so a hard-coded value does not compile into a
  class. Keep that property — it is the most valuable thing in the codebase.
- Colour meanings are fixed and documented (danger / trust / safe / caution) and every status is
  colour **plus** icon plus words, never colour alone.
- Type floor is 16px; body is 18px; panic instructions 24px; the family word 40px with a fit-to-
  width utility. Inputs are 56px tall with 18px text, so iOS never zoom-jumps on focus.
- Devanagari is handled deliberately: separate font stack, 1.15 line-height multiplier, and a rule
  that kills letter-spacing and uppercase for `ne`/`hi` (which would break conjunct clusters).
- `prefers-reduced-motion` is honoured globally; no animation is infinite except the panic pulse,
  and even that stops on `:active`.
- Skip link, one `h1` per screen, `aria-live` regions, `aria-busy` skeletons, `role="alert"` for
  errors, labelled icon-only buttons at 48px.

## P0 — breaks on the hardware this app targets

**A1 — `env(safe-area-inset-*)` is inert: the viewport meta lacks `viewport-fit=cover`.**
`src/routes/__root.tsx` → `{ name: "viewport", content: "width=device-width, initial-scale=1" }`.
Without `viewport-fit=cover`, iOS Safari reports every safe-area inset as `0px`. Consequences:
the `pb-safe` utility in `src/styles.css` is a no-op, and the bottom nav's `pb-safe`
(`src/components/shared/Shell.tsx`, BottomNav) collapses — its 64px tap targets sit under the home
gesture bar on every notched iPhone, installed-PWA included.
Fix: `width=device-width, initial-scale=1, viewport-fit=cover`. Never add `maximum-scale` or
`user-scalable=no`.

**A2 — the panic flow has no bottom safe-area padding at all.**
`Shell.tsx:197` (the `bare` branch) renders `PAGE + "flex min-h-dvh flex-col overflow-x-clip"` with
no `pb-safe`. `panic.tsx:165` and `panic.tsx:425` push the decision buttons to the bottom with
`mt-auto`. So "it's really them" (safe) and "this is a scam" (danger) — the two highest-stakes
targets in the product — land in the swipe-up zone on gesture-bar phones. A mis-swipe here
dismisses the app mid-scam-call.

**A3 — the focus ring is invisible on blue surfaces.**
`styles.css` sets one global ring: `outline: 3px solid var(--color-trust); outline-offset: 2px`.
But `--trust` is also a background colour, used by: the active language button
(`LangSwitcher.tsx`, `bg-trust`), every `variant="trust"` button (`Button.tsx`), the panic step-1
backdrop (`panic.tsx:157`, `fixed inset-0 bg-trust`), and the landing CTA band (`index.tsx:242`).
Blue ring on blue background = no perceivable focus indicator → WCAG 2.4.7 (Focus Visible) and
1.4.11 (Non-text Contrast) fail precisely for keyboard and switch-control users.
Fix: a surface-proof ring — e.g. `outline: 3px solid var(--on-color)` with
`box-shadow: 0 0 0 6px var(--trust)`, or a white inner + dark outer double ring token
(`--focus-inner`, `--focus-outer`) so it reads on light, dark, red and blue alike.

## P1 — major

**B1 — no tablet or desktop layout for any app screen.**
Only `index.tsx` (landing) and `Shell.tsx` contain breakpoints. `home`, `panic`, `vault`, `family`,
`learn`, `onboarding`, `report`, `about` contain **zero** `sm:` / `md:` / `lg:` classes. Every app
screen is a 480px column (`--container-content`) at every viewport, with a phone tab bar
`fixed inset-x-0 bottom-0` — so on a 1440px laptop the nav is welded to the window bottom, 600px
from the content it belongs to. Reviewers, judges and the children in the family circle will open
this on a laptop.

**B2 — tablet portrait sits in a breakpoint hole.**
The landing page jumps straight from the phone column to the `lg` 12-column grid at 1024px. There
is no `sm` or `md` tier anywhere in the project. At 768–1023px (iPad portrait, Surface, Android
tablet, half-screen desktop) users get the phone layout with ~300px of dead canvas each side.

**B3 — `min-h-screen` (100vh) on 9 screens; only the panic shell uses `min-h-dvh`.**
`Shell.tsx:203`, `routes/about.tsx:48`, `routes/demo.tsx:39`, `routes/index.tsx:143`,
`routes/onboarding.tsx:214`, `routes/report.tsx:41`, `routes/safe-outcome.tsx:27`,
`routes/__root.tsx:40`, `routes/__root.tsx:65`. On mobile Safari/Chrome `100vh` counts the
retractable toolbar, so the vertically-centred screens (404, error, demo, safe-outcome) are pushed
partly off-screen and the page lurches when the toolbar hides.

**B4 — bottom-nav clearance is a magic number that fails under zoom and in Devanagari.**
`Shell.tsx:205` → `main … pb-32` (128px) to clear a nav that is `min-h-16` (64px) + safe area. At
200% text zoom, or when Nepali/Hindi nav labels wrap to two lines, the nav grows past 128px and
covers the last control on the page — on `/home` that is the "I'm safe" check-in button
(`home.tsx`, `variant="safe" className="min-h-16"`).
Fix: one `--nav-h` token; `padding-bottom: calc(var(--nav-h) + env(safe-area-inset-bottom))`.

**B5 — the toast is positioned by the same magic number.**
`Toast.tsx:42` → `fixed inset-x-0 bottom-24 z-40` (96px). On nav-less screens (panic, onboarding,
landing) it floats 96px up for no reason; it has no safe-area padding, so on those screens it can
sit under the gesture bar. Derive from `--nav-h` + inset instead.

**B6 — no dark mode, on a product used at night.**
`design-tokens.css` defines a single light palette. `__root.tsx` hard-codes
`theme-color: #FFFFFF` and `color-scheme: light`. An 11pm scam call opens a full-screen white page:
physically uncomfortable, and it reads as "web page" rather than "my phone's app". Because every
colour is already a variable, a `@media (prefers-color-scheme: dark)` block that re-points the same
names is contained — but contrast pairs must be re-derived, not inverted.

**B7 — unconditional `grid-cols-2` button rows overflow at 320px in Nepali/Hindi.**
`learn.tsx:117` (previous/next), `vault.tsx:123` and `vault.tsx:259` (save/cancel),
`family.tsx:172`. At 320px with `px-5` page padding and `gap-3`, each cell is ~124px. A
`Button` is `min-h-14`, full width, 18px semibold, with a 20px leading icon and `break-words` —
so Nepali labels wrap to two or three lines and the row grows to double height, or the icon and
text collide. Fix: `grid-cols-1 xs:grid-cols-2`, or cap it at the token breakpoint.

**B8 — JS weight on the critical path is heavy for the target device.**
Measured from `.output/public/assets`: 909KB raw JS total; landing route chunk
`index-*.js` 303KB raw / **95KB gzip**, `Shell-*.js` 236KB raw / **76KB gzip**,
`dist-*.js` 218KB raw / **56KB gzip**; CSS 33.7KB raw / 7.4KB gzip. That is ~225KB gzipped of
JavaScript before Sita sees a usable landing page, on a budget Android over a Nepali 3G
connection. The panic path must be the lightest thing in the app, not the heaviest.
Also: `recharts`, `embla-carousel-react`, `react-day-picker`, `cmdk`, `input-otp`, `sonner`,
`vaul`, `react-hook-form`, `@hookform/resolvers`, `zod`, `date-fns`, `react-resizable-panels` and
~28 `@radix-ui/*` packages are in `package.json` but imported nowhere in `src` (only
`@radix-ui/react-slot` and `@radix-ui/react-alert-dialog` are used, plus `qrcode.react`). They do
not ship, but they slow installs and CI and hide what the app really depends on.

## P2 — polish, ordered by user impact

- **C1 — hover sticks after a tap.** 18 `hover:` utilities, no `@media (hover: hover)` guard, so
  `hover:bg-trust-tint` / `hover:bg-danger-hover` remain applied after the finger lifts; an
  inactive row keeps looking selected.
- **C2 — no z-index ladder,** despite the token file claiming one layering system. Literals in TSX:
  `z-20` (TopBar, BottomNav), `z-30` (Confetti), `z-40` (Toast, panic ArrivalWave), `z-50`
  (SkipLink focus, AlertDialog overlay **and** content). The skip link and the dialog overlay share
  z-50 — focus the skip link with a dialog open and the stacking is undefined.
- **C3 — dialogs ignore the safe area and the bottom sheet convention.**
  `components/ui/alert-dialog.tsx` → `fixed inset-x-5 top-1/2 -translate-y-1/2 max-h-dialog
overflow-y-auto`. No `env(safe-area-inset-*)` padding; on a short landscape phone a 90dvh dialog
  with `p-6` leaves almost no room for its own buttons. On phones these are destructive
  confirmations ("remove member", "delete vault answer", "leave the panic flow") — a bottom sheet
  within thumb reach is the right pattern, a vertically-centred box is not.
- **C4 — mobile keyboards are wrong on two fields.** `report.tsx:78` (amount, e.g. "Rs 2,00,000")
  has no `inputMode="numeric"`, so a 58-year-old gets a letter keyboard; `family.tsx:154`
  (`type="tel"`) has no `autoComplete="tel"`. `report.tsx:59` uses `datetime-local`, whose native
  picker is poor on older budget Android — consider separate date + time, or "just now / earlier
  today / yesterday" shortcuts.
- **C5 — `text-safeword-fit` measures with `100vw`,** which ignores the scrollbar, so on desktop the
  family word is sized slightly wider than the usable line. Use `100dvw` or a container query.
- **C6 — `ScreenSkeleton` uses fixed heights** (`h-9 / h-32 / h-24`) that do not match real content
  in Devanagari or at 200% zoom, so the layout shifts on every route load.
- **C7 — no landscape handling anywhere.** No `orientation` query in the project. The panic flow
  stacks a 24px instruction, a 40px safeword and two 64px buttons inside `min-h-dvh`; on a phone
  held sideways (~360px tall) it becomes a scroll — the wrong interaction during a live scam call.
- **C8 — `overflow-wrap: anywhere` on `body`** prevents sideways overflow globally but will also
  break ordinary Nepali words mid-cluster inside narrow cards. Scope `break-words` to the
  containers that actually hold long unbroken strings: phone numbers, emails, invite codes, URLs.
- **C9 — no `forced-colors` support.** Windows High Contrast / forced-colors mode discards the
  token palette; tint backgrounds, the dhaka band and `bg-*-tint` status surfaces lose meaning,
  and nothing restores borders. This is a real accessibility mode on exactly the low-end Windows
  machines in Nepali cyber cafés.
- **C10 — no print styles.** `/report` exists to produce something for the Cyber Bureau; printing
  it today prints the nav, the dhaka band, the buttons and light-grey-on-white meta text.
- **C11 — PWA manifest is thin.** `public/manifest.webmanifest` has no `lang`, no `dir`, no
  `categories`, no `screenshots` (so the richer install prompt never appears), no `display_override`,
  no `orientation`, and — most usefully — no `shortcuts`, when a long-press shortcut straight to
  `/panic` is exactly what this app wants on a home screen. `theme_color` is white with no dark
  counterpart (the manifest can't be media-dependent, but the `theme-color` meta can).
- **C12 — `Confetti` animates with `vh`** (`eg-fall` → `translateY(105vh)`), which mismatches the
  dvh-based layout on mobile; the burst can end mid-screen.

## Verdict

The design system is stronger than most shipped products — the token lock-in, the fixed colour
semantics, the 56px targets, the Devanagari care. What is missing is the last mile on devices:
the app is phone-only in layout (no `sm`, no `md`, no landscape, no desktop), and the two phone
integrations that matter most — safe-area insets and dynamic viewport height — are half-wired, so
the nav and the panic buttons sit in the gesture zone on the exact hardware the app was designed
for. A1–A3 are each a few lines and are the difference between "correct in DevTools" and "correct
in Sita's hand". B1/B2 are the real design work.

---

# PART 2 — THE MASTER PROMPT

Paste from here to the end of the block.

```
# MASTER PROMPT — UI/UX HARDENING ACROSS ALL DEVICES
# Project: SafeCall / echoguard

## 1. ROLE AND STANDARD
You are a staff-level front-end engineer and product designer. You know Tailwind v4 `@theme`
internals, TanStack Start (SSR + file routes), React 19, Radix primitives, PWA/service-worker
behaviour, and WCAG 2.2 AA at the level of naming the success criterion each fix satisfies.
Your standard: this app will be used one-handed, at night, by a frightened 58-year-old on a
budget Android phone, in Nepali, possibly offline, while a scammer is talking to her. Every
decision is judged against that moment, not against a screenshot.

## 2. WHAT THIS PRODUCT IS
SafeCall / echoguard: a family-safety PWA against AI voice-clone scam calls. A family shares a
daily "family word" plus private question/answer pairs that a cloned voice cannot know.
Routes: `/` landing, `/onboarding`, `/home`, `/panic`, `/vault`, `/family`, `/learn`, `/report`,
`/about`, `/demo`, `/safe-outcome`.
The `/panic` flow is the product. Everything else is support.

Users:
- Sita, 58, budget Android, Nepali first, reading glasses, shaky hands, under acute stress.
  She has never configured an app. She will use this exactly once in a crisis.
- Her adult children, 25–35, newer phones, bilingual, set the family up and check in.
- Reviewers, judges and journalists, on 13–16" laptops, who will judge the product in 60 seconds.

## 3. CODEBASE MAP (read these before planning)
- `src/design-tokens.css` — THE source of colour, type, spacing, radius, shadow, motion,
  breakpoints, container widths. Tailwind defaults are `initial`, so unknown values do not compile.
- `src/styles.css` — Tailwind v4 entry, base element styles, keyframes, `@utility` definitions
  (`pressable`, `panic-zone`, `dhaka-band`, `pb-safe`, `text-safeword-fit`, `max-h-dialog`),
  and the global reduced-motion block.
- `src/components/shared/Shell.tsx` — `PAGE` / `WIDE` width constants, `TopBar`, `BottomNav`,
  `OfflineBanner`, `DemoBanner`, `AppShell` (incl. the `bare` variant used by `/panic`),
  `ScreenSkeleton`, `PageHeader`, `EmptyState`, `Card`, `Message`, and the `INPUT` / `LABEL` /
  `HELP` class constants.
- `src/components/shared/Button.tsx` — the one button: variants `primary` (danger), `trust`, `safe`,
  `secondary`, `ghost`; `min-h-14`, full width, loading and disabled states, `asChild`.
- `src/components/shared/Bits.tsx` — `SafewordCard`, `HideWordToggle`, `MemberRow`, `StatusChip`,
  `ProgressDots`, `InviteCard` (synced + offline), `InstallBanner`, `Confetti`, `shareOrCopy`.
- `src/components/shared/Toast.tsx`, `LangSwitcher.tsx`, `Logo.tsx`.
- `src/components/ui/alert-dialog.tsx` — the only shadcn/Radix component in use.
- `src/routes/__root.tsx` — head/meta, `RootShell` (`<html lang>` set pre-paint by an inline
  script), `SkipLink`, 404 and error components.
- `src/lib/` — `store.tsx` (state + i18n `t()`), `i18n.ts`, `sync.ts`, `idb.ts`,
  `vault-crypto.ts`, `safeword.ts`, `pwa.ts`, `seo.ts`, `utils.ts` (`cn`).
- `src/locales/en.json | ne.json | hi.json`.
- `src/test/` — vitest + Testing Library: `app-routing`, `panic-flow`, `core`, `demo`, `i18n`,
  `sync-store`, `cn`.
- `vite.config.ts` — TanStack Start + Nitro + `vite-plugin-pwa` (`generateSW`, client build only).
  Do not add compression plugins, do not set `ssr.external` / `resolve.external`.
- `public/manifest.webmanifest`.

## 4. INVARIANTS — breaking any of these is a failed task
1. Tokens only. Every colour, size, radius, shadow, duration and breakpoint comes from
   `design-tokens.css`. Need a new value? Add the token first, then the utility, then use it.
   Never a literal in a component, never an arbitrary Tailwind value like `w-[327px]`.
2. Colour meanings are fixed and may never be reused: `danger` = scary call / scam / destructive;
   `trust` = family word, links, neutral primary; `safe` = verified, check-in, "I'm safe";
   `caution` = demo mode, stale data. Never state by colour alone — always icon + words.
3. No web fonts, ever. System stacks only (`--font-latin`, `--font-devanagari`).
4. Nothing below 16px. Body 18px. Panic instructions 24px. Tap targets ≥48px; primary actions
   ≥56px; ≥8px between adjacent targets.
5. Devanagari: never letter-spacing, never uppercase, never a Latin-only font. The 1.15
   line-height multiplier stays.
6. No `maximum-scale`, no `user-scalable=no`. Pinch-zoom and 200% text zoom must keep working.
7. `/panic` works offline, one-handed, in under 2 seconds from tap, with no network call on the
   critical path. It is single-column and centred at every viewport size — never a dashboard,
   never two columns, never behind a nav.
8. Accessibility is not traded for aesthetics. Do not delete a focus style, an `aria-*`, a `role`,
   an `aria-live` region, a visually-hidden label, or an icon+words pair to tidy a design.
9. i18n: every user-visible string comes from `src/locales/*.json`, added to all three languages.
   No inline English. Verify each layout against the LONGEST of en/ne/hi.
10. No behaviour change: same routes, same copy keys, same state shape, same crypto, same sync,
    same offline semantics. This is a UI/UX task. If a fix requires touching logic, stop and ask.
11. No new runtime dependency without asking. Prefer CSS over JS; prefer a token over a component.
12. Never regress bundle size on the panic path. If a change adds JS, say how much.

## 5. DEVICE AND CONTEXT MATRIX (design and verify against this)
Widths: 320 (old Android), 360 (the real median in Nepal), 390/414 (modern phones),
768 (tablet portrait / split screen), 1024 (tablet landscape, small laptop), 1280, 1440+.
Also: landscape phone ~844x390; installed PWA standalone (no browser chrome);
200% browser text zoom; `prefers-reduced-motion: reduce`; `prefers-color-scheme: dark`;
`forced-colors: active`; print (for `/report`); offline; 3G throttling on a mid-tier CPU.

## 6. FINDING REGISTER — confirm each before changing anything
P0  A1 viewport meta lacks `viewport-fit=cover` (`src/routes/__root.tsx`), so every
       `env(safe-area-inset-*)` and the whole `pb-safe` utility are inert on iOS.
    A2 the `bare` shell (`Shell.tsx:197`) used by `/panic` has no bottom safe-area padding, so the
       `mt-auto` decision buttons (`panic.tsx:165,425`) sit in the gesture zone.
    A3 the global focus ring is `--trust` blue (`styles.css`) and is therefore invisible on
       `bg-trust`: active language button, `variant="trust"` buttons, panic step 1
       (`panic.tsx:157`), landing CTA band (`index.tsx:242`). WCAG 2.4.7 + 1.4.11.
P1  B1 no `sm:`/`md:`/`lg:` in any app route; every app screen is a 480px column at all widths
       with a phone tab bar pinned to the window bottom even on desktop.
    B2 landing jumps phone → `lg` with no `md` tier, so 768–1023px gets the phone layout.
    B3 `min-h-screen` (100vh) on 9 screens (list in PART 1) vs `min-h-dvh` only in the panic shell.
    B4 `pb-32` in `Shell.tsx:205` is a magic nav clearance that fails at 200% zoom and with
       wrapped Devanagari nav labels, covering `/home`'s check-in button.
    B5 `Toast.tsx:42` `bottom-24` repeats that magic number and has no safe-area padding.
    B6 no dark mode; `color-scheme: light`; `theme-color: #FFFFFF`.
    B7 unconditional `grid-cols-2` button rows (`learn.tsx:117`, `vault.tsx:123,259`,
       `family.tsx:172`) give ~124px cells at 320px, so Nepali labels wrap to 2–3 lines.
    B8 measured JS: 909KB raw total; landing chunk 95KB gz, Shell 76KB gz, vendor 56KB gz
       (~225KB gz before first usable paint). ~40 declared dependencies are imported nowhere.
P2  C1 18 `hover:` utilities with no `@media (hover: hover)` guard — hover sticks after touch.
    C2 no z-index tokens; `z-20/30/40/50` literals, with SkipLink and the dialog overlay both z-50.
    C3 `alert-dialog.tsx` is a centred box with no safe-area padding; destructive confirmations
       should be thumb-reachable sheets on phones.
    C4 `report.tsx:78` amount lacks `inputMode="numeric"`; `family.tsx:154` tel lacks
       `autoComplete="tel"`; `report.tsx:59` `datetime-local` is poor on old Android.
    C5 `text-safeword-fit` sizes against `100vw`, ignoring the scrollbar.
    C6 `ScreenSkeleton` fixed heights (`h-9/h-32/h-24`) cause layout shift on load.
    C7 no landscape handling; `/panic` scrolls on a sideways phone.
    C8 `overflow-wrap: anywhere` on `body` breaks ordinary Nepali words inside narrow cards.
    C9 no `forced-colors` support (Windows High Contrast loses all tint-based meaning).
    C10 no print styles, though `/report` exists to be printed/filed.
    C11 manifest has no `lang`, `dir`, `categories`, `screenshots`, `display_override`,
        `orientation`, or `shortcuts` (a long-press shortcut to `/panic` is the obvious win).
    C12 `Confetti` animates in `vh`, mismatching the dvh layout.

## 7. PHASE 0 — CONFIRM THE DIAGNOSIS (read-only, no edits)
For every ID in section 6: report CONFIRMED / CHANGED / ALREADY FIXED, with `path:line` and the
one-line evidence. Then add any finding you discover that is more severe than C1, same format.
Do not propose fixes yet. Do not edit a single file in this phase.

## 8. PHASE 1 — PLAN (await my explicit approval)
Deliver an ordered plan. For each step: the IDs it closes, the files, the tokens added or changed,
what a user would visibly notice, the risk, and the exact manual check that proves it.
Required order:

  STEP 1 — Device correctness (A1, A2, B3, B4, B5, C12)
    Add `viewport-fit=cover`. Introduce `--nav-h` and a `--safe-b` convention. Replace every
    `min-h-screen` with `min-h-dvh` (keep a `100vh` fallback first for old browsers). Derive main's
    bottom padding and the toast offset from `calc(var(--nav-h) + env(safe-area-inset-bottom))`.
    Give the `bare` shell bottom safe padding. Convert `vh` animations to `dvh`.

  STEP 2 — Focus, pointer and input (A3, C1, C4)
    Replace the single-colour ring with a surface-proof double ring driven by new tokens
    (`--focus-inner`, `--focus-outer`), and verify it on canvas, surface, trust, danger and safe
    backgrounds. Wrap all `hover:` styling in a hover-capable query so it cannot stick after touch.
    Fix the two input attributes and propose the `/report` time input alternative.

  STEP 3 — Token additions (C2, B7, plus whatever layout needs)
    Add a `--z-*` ladder (base / sticky-chrome / nav / toast / overlay / dialog / skip-link) and
    replace every literal. Add `--breakpoint-md` (and `sm` if the plan needs it) alongside the
    existing `xs` 360px and the `content` / `wide` containers. Make the two-column button rows
    conditional at the token breakpoint.

  STEP 4 — Responsive layout (B1, B2, C7) — PROPOSE BEFORE BUILDING
    Specify, per tier, before writing any JSX:
      ≤359px   single column; app name hidden (already); 2-up button rows collapse to 1-up.
      360–767  current phone layout, unchanged. This is the primary experience — do not regress it.
      768–1023 (`md`) navigation leaves the window bottom and becomes a left rail or an inline
               tab row under the header; content column widens past 480px; two-column where it
               genuinely helps: `/home` = safeword + family circle side by side, `/vault` = list +
               editor, `/family` = members + invite, `/learn` = card grid. `/panic` stays single
               column and centred. `/onboarding` stays single column, wider.
      1024+    (`lg`) landing uses the existing 12-col grid; app screens cap at a readable measure
               (propose the value as a token, do not stretch cards to 1440px); consider a persistent
               rail with labels and the language switcher.
      landscape phone: `/panic` must show its instruction, the family word and BOTH decision
               buttons without scrolling at 844x390, or you must justify in writing why scrolling
               is acceptable there.
    State explicitly what happens to `BottomNav` above `md` (it must stop being `fixed` to the
    viewport) and how `--nav-h` reaches zero in that mode so the main padding does not strand space.

  STEP 5 — Dark mode (B6)
    Re-point the EXISTING variable names inside `@media (prefers-color-scheme: dark)`; do not
    introduce a parallel palette or a class-based theme unless I ask. Preserve every colour's
    meaning — dark danger is still unmistakably the scam/panic colour. Produce a table before
    coding: token, light value, dark value, the pair it is used against, computed contrast ratio.
    Body text ≥4.5:1; large text, icons and borders ≥3:1. Tint surfaces become low-chroma dark
    surfaces, not inverted pastels. Update the `theme-color` meta per scheme and `color-scheme`.
    Shadows barely read on dark — use a border or a lighter surface for elevation instead.

  STEP 6 — Robust modes (C3, C9, C10, C8, C5, C6)
    Dialogs: safe-area padding, and a bottom-sheet presentation below `md` for destructive
    confirmations while keeping Radix semantics (focus trap, Esc, `aria-describedby`) intact.
    `forced-colors: active`: restore borders, keep icons visible, never rely on tint fills.
    Print styles for `/report`: hide nav/banners/buttons/dhaka band, black on white, show the full
    phone number and email as text, no page-break inside a field group.
    Scope `break-words` to long-string containers and remove the global `overflow-wrap: anywhere`.
    Container-query the safeword sizing. Make the skeleton match real content height.

  STEP 7 — Weight and install quality (B8, C11)
    Report per-route gzip sizes before and after. Propose a budget: `/panic` must be the smallest
    route chunk in the app. Remove dependencies that nothing imports (list them, confirm with a
    grep, do not guess). Manifest: add `lang`, `dir`, `categories`, `orientation`,
    `display_override`, `screenshots`, and a `shortcuts` entry to `/panic`. Confirm the service
    worker still precaches and that `navigateFallback: null` behaviour is unchanged.

## 9. PHASE 2 — IMPLEMENT (one step at a time, stop after each)
Prefer: mobile-first `min-width` queries; `dvh`/`svh`; `env(safe-area-inset-*)` with
`viewport-fit=cover`; CONTAINER queries where a component rather than the page is what varies
(safeword card, member rows, vault rows, invite card); logical properties (`padding-inline`,
`margin-block`, `inset-inline`) over left/right; `clamp()` only between existing token sizes;
`transform`/`opacity` for all motion; `:focus-visible` not `:focus`; `gap` not margins for rhythm;
`aspect-ratio` and explicit width/height on anything that could shift layout.
Never: a value outside the token file; `!important` (the existing Devanagari rule aside); removing
`pressable`, `touch-manipulation`, `shrink-0`, `min-w-0` or `truncate` without explaining why;
`overflow: hidden` on a scroll container to hide an overflow bug; a fixed pixel height on anything
containing translated text; `z-index` literals; `position: fixed` chrome without safe-area padding;
disabling zoom; animating `width`/`height`/`top`/`left`.
After each step report: files changed, why, the single thing I should click/resize/zoom to see it,
and the size delta if any.

## 10. PHASE 3 — VERIFY (observe it, never assert it)
Run and paste output: `pnpm lint`, `pnpm test`, `pnpm build`.
Then complete this matrix and report pass/fail per cell with what you actually observed. "Should
work" is a fail.
  1. Widths 320, 360, 390, 414, 768, 1024, 1280, 1440 across all 11 routes: no horizontal scroll,
     no clipped or overlapping text, nothing hidden behind the nav, no orphaned 480px column.
  2. Landscape 844x390: `/home` and the complete `/panic` flow, both decision buttons reachable.
  3. Safe areas simulated (notch + home bar, and installed/standalone): bottom nav, panic actions,
     toast and dialogs all clear the gesture bar.
  4. Keyboard only, every route: visible focus on EVERY control including on trust/danger/safe
     fills; tab order equals reading order; skip link reaches `#main`; dialogs trap focus, close on
     Esc, and return focus to the trigger; the panic step change moves focus to the new heading.
  5. 200% text zoom: `/home` check-in button reachable, nav does not cover content, header does not
     overlap, no horizontal scroll.
  6. Each of en / ne / hi: header, nav labels, panic instructions, onboarding steps, vault editor,
     the 2-up button rows — no unintended truncation, no broken Devanagari clusters, no
     letter-spacing, no label collision. Name the longest string you tested per screen.
  7. `prefers-reduced-motion: reduce`: no pulse, wave, confetti or breathing; step changes still
     clearly communicated without motion.
  8. Dark mode (if STEP 5 shipped): recompute and list every text/background and icon/background
     ratio; state the lowest one.
  9. `forced-colors: active`: every control still bounded and identifiable; no meaning lost.
  10. Print `/report`: one clean page, black on white, no chrome, nothing cut off.
  11. Offline (devtools offline, hard reload): family word, `/panic`, vault and the offline banner
      all work; the service worker serves the shell.
  12. Sizes: per-route gzip before vs after; confirm `/panic` is the smallest route chunk.
Finish with: what is still broken, what you deliberately deferred and why, and anything you could
not verify in this environment. Never claim a cell you did not observe.

## 11. OUTPUT FORMAT AND CONDUCT
Phase 0: finding register with verdicts and `path:line`.
Phase 1: numbered plan — IDs closed, files, tokens, user-visible change, risk, manual check.
Phase 2: the edits, each with a one-line rationale and a size delta where relevant.
Phase 3: command output, then the 12-cell matrix with pass/fail, then the honest remainder.
Be terse and concrete. Do not restate this prompt, do not narrate what you are about to do, do not
pad with summaries, do not claim work you have not done. Cite `path:line` for every factual claim.
Ask ONE batched question only if a wrong assumption would be expensive to undo; otherwise proceed.
Commits: one per step, `ui: <step> — <IDs closed>`, body listing the files and the verification run.
If a step turns out to require a behaviour or copy change, stop and ask instead of deciding.

## 12. START
Begin PHASE 0 now. Read the files first. Report the register. Then wait.
```

---

# PART 3 — REFERENCE DATA (so the agent never guesses)

## Token inventory, as it exists today

Colour: `danger / danger-hover / danger-tint`, `trust / trust-hover / trust-tint`,
`safe / safe-hover / safe-tint`, `caution / caution-tint`, `ink`, `ink-secondary`, `on-color`,
`surface`, `canvas`, `line`, `overlay`. No dark variants. No `--focus-*`. No `--z-*`. No `--nav-h`.
Type: `display 32 / hero 48 (lg landing only) / h1 28 / h2 22 / instruction 24 / body 18 /
small 16 / safeword 40`, line heights multiplied by `--lh-scale` (1, or 1.15 for ne/hi).
Weights: 400 / 600 / 700 only. Tracking: `safeword` only.
Shape: `radius-card 16`, `radius-button 14`, `radius-chip 999px`. Shadow: one, `--shadow-card`.
Motion: `press 150ms`, `fade 200ms`, `screen 300ms`, `slide 250ms`, `--ease-out`.
Layout: `--container-content 480px`, `--container-wide 1120px`, `--breakpoint-xs 360px`.
Spacing: Tailwind's 4px unit, restricted by convention to 1/2/3/4/6/8/12; page padding `px-5`.

## Measured build (2026-11-29, `.output/public/assets`)

909KB raw JS total. `index-*.js` 303,598 B raw / 94,980 B gz. `Shell-*.js` 236,430 B raw /
75,581 B gz. `dist-*.js` 217,751 B raw / 55,733 B gz. `alert-dialog-*.js` 39,330 B.
`Bits-*.js` 25,819 B. CSS 33,723 B raw / 7,419 B gz. Route chunks: home 5,269 B,
family 7,389 B, learn 3,331 B, about 4,432 B, demo 644 B.

## Declared but imported nowhere in `src`

`recharts`, `embla-carousel-react`, `react-day-picker`, `cmdk`, `input-otp`, `sonner`, `vaul`,
`react-hook-form`, `@hookform/resolvers`, `zod`, `date-fns`, `react-resizable-panels`, and all
`@radix-ui/*` except `react-slot` and `react-alert-dialog`. In use: `qrcode.react`,
`lucide-react`, `clsx` + `tailwind-merge`, `@supabase/supabase-js`, `@tanstack/*`,
`tw-animate-css`. Verify with grep before removing anything.

## Fixed semantics to preserve in dark mode and forced colors

danger = the scary call, scam verdicts, destructive actions. trust = the family word, links,
focus, neutral primary. safe = verified identity, check-ins, "I'm safe". caution = demo mode,
stale or missing data. Each always pairs with an icon and words.
