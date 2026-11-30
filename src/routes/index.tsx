import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  BatteryFull,
  Captions,
  Check,
  CheckCircle2,
  Grid3x3,
  Home,
  Lock,
  MicOff,
  PhoneIncoming,
  PhoneOff,
  Play,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Signal,
  Volume2,
  Wifi,
  XCircle,
} from "lucide-react";
import { LogoMark } from "@/components/eg/Logo";
import { PAGE, TopBar, WIDE, usePageTitle } from "@/components/eg/Shell";
import { Button } from "@/components/eg/Button";
import { useStore } from "@/lib/store";
import { pageHead } from "@/lib/seo";
import { GITHUB_URL } from "@/lib/links";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "SafeCall",
      "Is it really your family calling? Check a scary call in under a minute with a daily family word, whether it's a cloned voice, a hacked WhatsApp or a fake embassy call.",
      { share: true },
    ),
  component: Landing,
});

const FOOTER_LINK =
  "inline-flex min-h-14 items-center rounded-button px-3 font-semibold text-trust underline underline-offset-4 hover:bg-trust-tint";

/** "Built in Nepal" with a flag image (Windows shows the 🇳🇵 emoji as the letters "NP"). */
function BuiltInNepal({ className = "" }: { className?: string }) {
  const { t } = useStore();
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      {t("landing.footerBuilt")}
      <img src="/nepal-flag.svg" alt="" width="14" height="18" className="shrink-0" />
    </span>
  );
}

export function SiteFooter({ wide = false }: { wide?: boolean }) {
  const { t } = useStore();
  return (
    <footer className="mt-12 bg-surface">
      <div aria-hidden="true" className="dhaka-band" />
      <div className={cn(wide ? WIDE : PAGE, "space-y-3 py-8 text-center")}>
        <p className="font-semibold">
          <BuiltInNepal />
        </p>
        <p className="text-small text-ink-secondary">{t("landing.footerPrivacy")}</p>
        <ul className="flex flex-wrap justify-center gap-3">
          <li>
            <Link to="/about" className={FOOTER_LINK}>
              {t("landing.about")}
            </Link>
          </li>
          <li>
            <Link to="/about" hash="privacy" className={FOOTER_LINK}>
              {t("landing.privacy")}
            </Link>
          </li>
          <li>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className={FOOTER_LINK}>
              {t("landing.github")}
            </a>
          </li>
          <li>
            <Link to="/help" className={FOOTER_LINK}>
              {t("help.title")}
            </Link>
          </li>
          <li>
            <Link to="/report" className={FOOTER_LINK}>
              {t("landing.report")}
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}

/** The call timer: starts at 0:47 (the scam is already under way) and counts like a real call. */
function useCallTimer(start = 47) {
  const [sec, setSec] = useState(start);
  useEffect(() => {
    const id = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

const CALL_BUTTONS = [
  { Icon: MicOff, label: "mute", end: false },
  { Icon: Grid3x3, label: "keypad", end: false },
  { Icon: Volume2, label: "speaker", end: false },
  { Icon: PhoneOff, label: "end", end: true },
] as const;

/**
 * The scam call as Linda sees it on her phone: an in-call screen with live captions of the cloned
 * voice (red) and Linda's one question (blue), then SafeCall's verdict arriving as a notification.
 * The words are real text for screen readers; the phone chrome around them is decorative.
 */
function CallTranscript() {
  const { t } = useStore();
  const timer = useCallTimer();
  return (
    <figure className="mx-auto w-full max-w-sm">
      {/* Phones: just the call card (a phone drawn inside a phone looks odd). Desktop: the phone. */}
      <div className="rounded-card shadow-card lg:rounded-phone lg:bg-phone-bezel lg:p-2">
        <div className="call-screen relative overflow-hidden rounded-card px-4 py-4 text-on-color antialiased lg:rounded-phone lg:pt-3">
          {/* Status bar and camera cut-out. */}
          <div
            aria-hidden="true"
            className="hidden items-center justify-between px-2 text-small font-semibold lg:flex"
          >
            <span>7:42</span>
            <span className="h-7 w-24 rounded-chip bg-phone-bezel" />
            <span className="flex items-center gap-1">
              <Signal className="size-4" />
              <Wifi className="size-4" />
              <BatteryFull className="size-5" />
            </span>
          </div>

          {/* Caller: the name his phone number shows, which the scammer has spoofed. */}
          <div className="text-center lg:mt-3">
            <p className="text-h2 font-normal">
              Jake <span className="text-on-color/70">· {t("roles.grandson")}</span>
            </p>
            <p aria-hidden="true" className="font-mono text-phone text-on-color/70">
              {timer}
            </p>
          </div>

          {/* Live captions: what was said on the call. */}
          <div className="mt-3 rounded-card bg-on-color/10 p-3 text-phone">
            <p className="flex items-center gap-2 font-semibold text-on-color/70">
              <Captions className="size-4 shrink-0" aria-hidden="true" />
              {t("landing.callCaptions")}
            </p>
            <ol className="mt-2 space-y-2">
              <li className="mr-6 rounded-card rounded-tl-none bg-danger px-3 py-2">
                {t("landing.callLine1")}
              </li>
              <li className="ml-6 rounded-card rounded-tr-none bg-trust px-3 py-2">
                <span className="font-semibold text-on-color/80">Linda: </span>
                {t("landing.callAsk")}
              </li>
              <li className="mr-6 rounded-card rounded-tl-none bg-danger px-3 py-2">
                {t("landing.callLine3")}
              </li>
            </ol>
          </div>

          {/* SafeCall's verdict, arriving like a phone notification. */}
          <div
            role="note"
            className="animate-eg-screen-in mt-3 flex items-start gap-3 rounded-card bg-surface p-3 text-phone text-ink shadow-card"
          >
            <LogoMark className="size-8 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline justify-between gap-2 text-ink-secondary">
                <span className="font-semibold">SafeCall</span>
                <span>{t("time.justNow")}</span>
              </p>
              <p className="font-bold text-danger">{t("panic.scam")}</p>
              <p>{t("landing.callNotif")}</p>
            </div>
          </div>

          {/* Call controls. */}
          <ul aria-hidden="true" className="mt-3 hidden grid-cols-4 gap-2 text-center lg:grid">
            {CALL_BUTTONS.map(({ Icon, label, end }) => (
              <li key={label} className="flex justify-center">
                <span
                  className={cn(
                    "flex size-12 items-center justify-center rounded-chip",
                    end ? "bg-danger" : "bg-on-color/15",
                  )}
                >
                  <Icon className="size-6" />
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-small text-ink-secondary">
        {t("landing.callCaption")}
      </figcaption>
    </figure>
  );
}

/*
 * "How it works" glimpses: small versions of SafeCall's real screens, built from the same tokens,
 * so the steps show the product instead of describing it. Decorative (the step text says it all).
 * Every glimpse has the same shape: a screen on top (it stretches, so the three line up) and one
 * result row at the bottom.
 */

/** A small dark call screen, matching the phone at the top of the page. */
function MiniCall({ line }: { line: string }) {
  const { t } = useStore();
  return (
    <div className="call-screen flex flex-col justify-center gap-3 rounded-card p-4 text-phone text-on-color antialiased">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-chip bg-on-color/20 text-small font-semibold">
          R
        </span>
        <div className="min-w-0">
          <p className="text-on-color/70">{t("landing.callIncoming")}</p>
          <p className="text-small font-semibold">Jake · {t("roles.grandson")}</p>
        </div>
      </div>
      <p className="mr-4 rounded-card rounded-tl-none bg-danger px-3 py-2">{line}</p>
    </div>
  );
}

/** Step 1: the hidden family word card, and the family phones that share it. */
function GlimpseWord() {
  const { t } = useStore();
  return (
    <>
      <div className="flex flex-col justify-center rounded-card border-2 border-trust bg-trust-tint p-4">
        <p className="flex items-center gap-2 text-small font-semibold">
          <Lock className="size-4 shrink-0 text-trust" />
          {t("home.wordLabel")}
        </p>
        <p lang="en" className="mt-1 text-display font-bold tracking-safeword text-trust">
          • • • • •
        </p>
        <p className="text-small text-ink-secondary">{t("landing.gNew")}</p>
      </div>
      <div className="flex min-h-16 items-center gap-3 rounded-card bg-surface px-4 py-3">
        <div className="flex shrink-0 -space-x-2">
          {["L", "J", "E"].map((n, i) => (
            <span
              key={n}
              className={cn(
                "flex size-9 items-center justify-center rounded-chip border-2 border-surface text-small font-bold text-on-color",
                i === 0 ? "bg-trust" : i === 1 ? "bg-safe" : "bg-caution",
              )}
            >
              {n}
            </span>
          ))}
        </div>
        <p className="text-small font-semibold">{t("landing.gPhones")}</p>
      </div>
    </>
  );
}

/** Step 2: the call arrives, and the one big red button on Home. */
function GlimpseCall() {
  const { t } = useStore();
  return (
    <>
      <MiniCall line={t("landing.callLine1")} />
      <div className="flex min-h-16 items-center gap-3 rounded-card bg-danger px-4 py-3 text-on-color shadow-card">
        <PhoneIncoming className="shrink-0" />
        <span className="font-bold">{t("home.panicTitle")}</span>
      </div>
    </>
  );
}

/** Step 3: the caller dodges the question; the verdict and Jake's real last check-in. */
function GlimpseVerdict({ checkedIn }: { checkedIn: string }) {
  const { t } = useStore();
  return (
    <>
      <MiniCall line={t("landing.gForgot")} />
      <div className="min-h-16 space-y-1 rounded-card bg-surface px-4 py-3">
        <p className="flex items-center gap-2 font-bold text-danger">
          <ShieldAlert className="size-5 shrink-0" />
          {t("panic.scam")}
        </p>
        <p className="flex items-start gap-2 text-small font-semibold text-safe">
          <ShieldCheck className="mt-0.5 size-5 shrink-0" />
          <span className="text-ink">
            {t("panic.checkedIn", { name: "Jake", ago: checkedIn })} · London
          </span>
        </p>
      </div>
    </>
  );
}

/**
 * Landing page, written like an editorial page rather than a template: a left-aligned serif
 * headline, the scam call as a transcript, numbered steps on hairline rules (no card grid),
 * large figures, the story in two columns, and one closing call to action. Phones: one column.
 */
function Landing() {
  const { t, ready, data, ago, now } = useStore();
  usePageTitle(t("app.name"));
  const steps = [
    { tt: t("landing.how1t"), d: t("landing.how1"), glimpse: <GlimpseWord /> },
    { tt: t("landing.how2t"), d: t("landing.how2"), glimpse: <GlimpseCall /> },
    {
      tt: t("landing.how3t"),
      d: t("landing.how3"),
      glimpse: <GlimpseVerdict checkedIn={ago(now - 3600000)} />,
    },
  ];
  const stats = [
    { v: "$893M", l: t("landing.stat1") },
    { v: "47%", l: t("landing.stat2") },
    { v: t("landing.stat3v"), l: t("landing.stat3") },
  ];
  const trust = [t("landing.trust1"), t("landing.trust2"), t("landing.trust3")];
  const start =
    ready && data.circle ? (
      <Button asChild variant="trust" icon={Home} className="lg:w-auto lg:px-6">
        <Link to="/home">{t("landing.continueHome")}</Link>
      </Button>
    ) : (
      <Button asChild variant="trust" icon={Shield} className="lg:w-auto lg:px-6">
        <Link to="/onboarding">{t("landing.protect")}</Link>
      </Button>
    );

  return (
    <div className="min-h-screen bg-canvas">
      <TopBar wide />
      <main id="main" className="animate-eg-fade-in">
        {/* Hero */}
        <section
          className={cn(
            WIDE,
            "grid gap-10 pt-8 pb-12 lg:grid-cols-12 lg:items-start lg:gap-12 lg:pt-4 lg:pb-8",
          )}
        >
          <div className="lg:col-span-7 lg:pt-16">
            <h1 className="text-display font-bold lg:text-hero">{t("landing.headline")}</h1>
            <p className="mt-4 lg:max-w-prose">{t("landing.sub")}</p>
            <div className="mt-6 grid gap-3 lg:flex lg:flex-wrap">
              {start}
              <Button asChild variant="outline" icon={Play} className="lg:w-auto lg:px-6">
                <Link to="/demo">{t("landing.seeHow")}</Link>
              </Button>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-small font-semibold text-ink">
              {trust.map((l) => (
                <li key={l} className="flex items-center gap-1">
                  <Check className="size-5 shrink-0 text-safe" aria-hidden="true" />
                  {l}
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-5">
            <CallTranscript />
          </div>
        </section>

        {/* How it works: three steps joined by a line, each with a glimpse of the real screen. */}
        <section aria-labelledby="how" className="border-t border-line bg-surface py-12 lg:py-16">
          <div className={WIDE}>
            <h2 id="how" className="text-h1 font-bold">
              {t("landing.howTitle")}
            </h2>
            <p className="mt-2 text-small text-ink-secondary lg:hidden">{t("landing.howSwipe")}</p>
            {/* Phones: a swipe row (the next step peeks in), so the page stays short. Desktop: 3 columns. */}
            <ol
              tabIndex={0}
              aria-label={t("landing.howTitle")}
              className="-mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 lg:mx-0 lg:mt-8 lg:grid lg:snap-none lg:grid-cols-3 lg:gap-8 lg:overflow-visible lg:px-0 lg:pb-0"
            >
              {steps.map((s, i) => (
                <li
                  key={s.tt}
                  className="flex w-[85%] min-w-0 shrink-0 snap-center flex-col lg:w-auto"
                >
                  {/* Number centred over its panel; the line joins the steps on wide screens. */}
                  <div className="flex items-center justify-center gap-3" aria-hidden="true">
                    <span
                      className={cn(
                        "hidden h-0.5 flex-1 lg:block",
                        i > 0 ? "bg-line" : "bg-transparent",
                      )}
                    />
                    <span
                      className={cn(
                        "flex size-12 shrink-0 items-center justify-center rounded-chip text-h2 font-bold text-on-color",
                        i === 2 ? "bg-danger" : "bg-trust",
                      )}
                    >
                      {i + 1}
                    </span>
                    <span
                      className={cn(
                        "hidden h-0.5 flex-1 lg:block",
                        i < 2 ? "bg-line" : "bg-transparent",
                      )}
                    />
                  </div>
                  {/* Picture first, so all three line up whatever the text length. */}
                  <div
                    aria-hidden="true"
                    className="mt-4 flex flex-col gap-3 rounded-card bg-canvas p-4 lg:h-80 [&>:first-child]:flex-1 lg:[&>:last-child]:h-28"
                  >
                    {s.glimpse}
                  </div>
                  <h3 className="mt-5 text-h2 font-bold">{s.tt}</h3>
                  <p className="mt-2 text-ink-secondary">{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Why it matters: large figures, no boxes. */}
        <section aria-labelledby="stats" className={cn(WIDE, "py-12 lg:py-16")}>
          <h2 id="stats" className="text-h1 font-bold">
            {t("landing.statsTitle")}
          </h2>
          <dl className="mt-8 grid gap-8 lg:grid-cols-3 lg:gap-12">
            {stats.map((s) => (
              <div key={s.v} className="min-w-0 border-l-4 border-danger pl-4">
                <dt className="font-display text-display font-bold text-danger lg:text-hero">
                  {s.v}
                </dt>
                <dd className="mt-1">{s.l}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-small text-ink-secondary">{t("landing.statsNote")}</p>
        </section>

        {/* Meet Linda: the story, then with and without SafeCall side by side. */}
        <section aria-labelledby="story" className="border-t border-line bg-surface py-12 lg:py-16">
          <div className={WIDE}>
            <h2 id="story" className="text-h1 font-bold">
              {t("landing.storyTitle")}
            </h2>
            <p className="mt-4 border-l-4 border-trust pl-4 text-ink lg:max-w-3xl lg:text-h2">
              {t("landing.story")}
            </p>
            <div className="mt-8 grid gap-8 lg:grid-cols-2 lg:gap-12">
              <div className="min-w-0 border-t-2 border-danger pt-4">
                <p className="flex items-center gap-2 font-bold text-danger">
                  <XCircle className="shrink-0" aria-hidden="true" /> {t("landing.withoutTitle")}
                </p>
                <p className="mt-2">{t("landing.without")}</p>
              </div>
              <div className="min-w-0 border-t-2 border-safe pt-4">
                <p className="flex items-center gap-2 font-bold text-safe">
                  <CheckCircle2 className="shrink-0" aria-hidden="true" /> {t("landing.withTitle")}
                </p>
                <p className="mt-2">{t("landing.with")}</p>
              </div>
            </div>
          </div>
        </section>

        {/* One closing call to action. */}
        <section className="bg-trust py-12 text-on-color lg:py-16">
          <div className={cn(WIDE, "lg:flex lg:items-center lg:justify-between lg:gap-12")}>
            <div>
              <h2 className="text-h1 font-bold">{t("landing.ctaTitle")}</h2>
              <p className="mt-2 text-trust-tint">{t("landing.ctaText")}</p>
            </div>
            <div className="mt-6 grid gap-3 lg:mt-0 lg:flex lg:shrink-0">
              <Button
                asChild
                variant="outline"
                icon={Shield}
                className="border-surface lg:w-auto lg:px-6"
              >
                <Link to={ready && data.circle ? "/home" : "/onboarding"}>
                  {ready && data.circle ? t("landing.continueHome") : t("landing.protect")}
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter wide />
    </div>
  );
}
