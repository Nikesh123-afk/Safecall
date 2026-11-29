import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Ban,
  Check,
  CheckCircle2,
  Home,
  Lock,
  Play,
  Shield,
  ShieldCheck,
  Siren,
  WifiOff,
  X,
  XCircle,
} from "lucide-react";
import { PAGE, TopBar, usePageTitle } from "@/components/eg/Shell";
import { Button } from "@/components/eg/Button";
import { LogoMark } from "@/components/eg/Logo";
import { useStore } from "@/lib/store";
import { pageHead } from "@/lib/seo";
import { GITHUB_URL } from "@/lib/links";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "SafeCall",
      "Your family's voice is no longer proof. SafeCall stops AI voice-clone scam calls with a daily family word.",
      { share: true },
    ),
  component: Landing,
});

const FOOTER_LINK =
  "inline-flex min-h-14 items-center rounded-button px-3 font-semibold text-trust underline underline-offset-4 hover:bg-trust-tint";

export function SiteFooter() {
  const { t } = useStore();
  return (
    <footer className="mt-12 border-t border-line bg-surface py-8">
      <div className={cn(PAGE, "space-y-3 text-center")}>
        <p className="font-semibold">{t("landing.footerBuilt")}</p>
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
            <Link to="/report" className={FOOTER_LINK}>
              {t("landing.report")}
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}

/** Decorative phone showing the first panic step, so visitors see the product in one glance. */
function PhoneMockup() {
  const { t } = useStore();
  return (
    <figure className="mx-auto w-full max-w-72">
      <div
        aria-hidden="true"
        className="rounded-card border-8 border-ink bg-surface p-3 shadow-card"
      >
        <div className="mb-3 flex gap-1">
          <span className="h-2 flex-1 rounded-chip bg-trust" />
          <span className="h-2 flex-1 rounded-chip bg-line" />
          <span className="h-2 flex-1 rounded-chip bg-line" />
        </div>
        <p className="font-bold">{t("panic.breathe")}</p>
        <p className="mt-2 rounded-button bg-trust-tint p-2 text-small font-semibold">
          {t("panic.ask")}
        </p>
        <p className="mt-2 flex items-center gap-2 rounded-button border-2 border-trust p-2">
          <Lock className="size-5 shrink-0 text-trust" />
          <span lang="en" className="text-h2 font-bold tracking-safeword text-trust">
            JUNIPER
          </span>
        </p>
        <div className="mt-3 grid gap-2">
          <span className="flex min-h-12 items-center gap-2 rounded-button bg-safe px-3 text-small font-semibold text-on-color">
            <Check className="size-5 shrink-0" /> {t("panic.knew")}
          </span>
          <span className="flex min-h-12 items-center gap-2 rounded-button bg-danger px-3 text-small font-semibold text-on-color">
            <X className="size-5 shrink-0" /> {t("panic.didnt")}
          </span>
        </div>
      </div>
      <figcaption className="mt-2 text-center text-small text-ink-secondary">
        {t("landing.mockCaption")}
      </figcaption>
    </figure>
  );
}

function Landing() {
  const { t, ready, data } = useStore();
  usePageTitle(t("app.name"));
  const stats = [
    { v: "$16B", l: t("landing.stat1") },
    { v: "47%", l: t("landing.stat2") },
    { v: t("landing.stat3v"), l: t("landing.stat3") },
  ];
  const how = [
    { Icon: Lock, tone: "bg-trust-tint text-trust", tt: t("landing.how1t"), d: t("landing.how1") },
    {
      Icon: Siren,
      tone: "bg-danger-tint text-danger",
      tt: t("landing.how2t"),
      d: t("landing.how2"),
    },
    {
      Icon: ShieldCheck,
      tone: "bg-safe-tint text-safe",
      tt: t("landing.how3t"),
      d: t("landing.how3"),
    },
  ];
  const trust = [
    { Icon: WifiOff, l: t("landing.trust1") },
    { Icon: Lock, l: t("landing.trust2") },
    { Icon: Ban, l: t("landing.trust3") },
  ];
  return (
    <div className="min-h-screen bg-canvas">
      <TopBar />
      <main id="main" className={cn(PAGE, "animate-eg-fade-in")}>
        <section className="pt-8 pb-6 text-center">
          <LogoMark className="mx-auto size-20" />
          <h1 className="mt-4 text-display font-bold">{t("landing.headline")}</h1>
          <p className="mt-3 text-ink-secondary">{t("landing.sub")}</p>
          <div className="mt-6 grid gap-3">
            {ready && data.circle ? (
              <Button asChild variant="trust" icon={Home}>
                <Link to="/home">{t("landing.continueHome")}</Link>
              </Button>
            ) : (
              <Button asChild variant="trust" icon={Shield}>
                <Link to="/onboarding">{t("landing.protect")}</Link>
              </Button>
            )}
            <Button asChild variant="secondary" icon={Play}>
              <Link to="/demo">{t("landing.seeHow")}</Link>
            </Button>
          </div>
        </section>

        <ul className="grid gap-2 rounded-card border border-line bg-surface p-4 shadow-card">
          {trust.map(({ Icon, l }) => (
            <li key={l} className="flex items-center gap-3 font-semibold">
              <Icon className="shrink-0 text-trust" aria-hidden="true" />
              {l}
            </li>
          ))}
        </ul>

        <section aria-labelledby="how" className="py-8">
          <h2 id="how" className="text-h2 font-bold">
            {t("landing.howTitle")}
          </h2>
          <ol className="mt-4 grid gap-3">
            {how.map(({ Icon, tone, tt, d }, i) => (
              <li
                key={tt}
                className="flex min-w-0 gap-4 rounded-card border border-line bg-surface p-4 shadow-card"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-12 shrink-0 items-center justify-center rounded-chip",
                    tone,
                  )}
                >
                  <Icon />
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">
                    {i + 1}. {tt}
                  </p>
                  <p className="text-ink-secondary">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <PhoneMockup />

        <section aria-labelledby="stats" className="py-8">
          <h2 id="stats" className="text-h2 font-bold">
            {t("landing.statsTitle")}
          </h2>
          <ul className="mt-4 grid gap-3">
            {stats.map((s) => (
              <li
                key={s.v}
                className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 rounded-card border border-line bg-surface p-4 shadow-card"
              >
                <span className="shrink-0 text-h1 font-bold text-danger">{s.v}</span>
                <span className="min-w-0">{s.l}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-small text-ink-secondary">{t("landing.statsNote")}</p>
        </section>

        <section aria-labelledby="story" className="pb-6">
          <h2 id="story" className="text-h2 font-bold">
            {t("landing.storyTitle")}
          </h2>
          <p className="mt-3">{t("landing.story")}</p>
          <div className="mt-4 grid gap-3">
            <div className="rounded-card border-l-8 border-danger bg-danger-tint p-4">
              <p className="flex items-center gap-2 font-bold text-danger">
                <XCircle className="shrink-0" aria-hidden="true" /> {t("landing.withoutTitle")}
              </p>
              <p className="mt-1">{t("landing.without")}</p>
            </div>
            <div className="rounded-card border-l-8 border-safe bg-safe-tint p-4">
              <p className="flex items-center gap-2 font-bold text-safe">
                <CheckCircle2 className="shrink-0" aria-hidden="true" /> {t("landing.withTitle")}
              </p>
              <p className="mt-1">{t("landing.with")}</p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
