import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, CheckCircle2, Home, Play, Shield, ShieldAlert, XCircle } from "lucide-react";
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
      "Your family's voice is no longer proof. SafeCall stops AI voice-clone scam calls with a daily family word.",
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
            <Link to="/report" className={FOOTER_LINK}>
              {t("landing.report")}
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}

/**
 * The scam call, as it happens: the cloned voice (red), Sita's one question (blue), the caller
 * failing it, and SafeCall's verdict. Real text, so it is read out by screen readers too.
 */
function CallTranscript() {
  const { t } = useStore();
  return (
    <figure className="w-full">
      <div className="rounded-card bg-ink p-5 text-on-color shadow-card">
        <div className="flex items-center gap-3 border-b border-ink-secondary pb-4">
          <span
            aria-hidden="true"
            className="flex size-12 shrink-0 items-center justify-center rounded-chip bg-trust font-display text-h2 font-bold"
          >
            R
          </span>
          <div className="min-w-0">
            <p className="text-small text-trust-tint">{t("landing.callIncoming")}</p>
            <p className="font-semibold">Rajesh · {t("roles.son")}</p>
          </div>
        </div>
        <ol className="mt-4 space-y-3">
          <li className="mr-8 rounded-card bg-danger p-3">{t("landing.callLine1")}</li>
          <li className="ml-8 rounded-card bg-trust-tint p-3 text-ink">
            <span className="block text-small font-semibold text-trust">Sita</span>
            {t("landing.callAsk")}
          </li>
          <li className="mr-8 rounded-card bg-danger p-3">{t("landing.callLine3")}</li>
          <li className="flex items-center gap-2 rounded-button bg-surface p-3 font-semibold text-danger">
            <ShieldAlert className="shrink-0" aria-hidden="true" />
            {t("panic.scam")}
          </li>
        </ol>
      </div>
      <figcaption className="mt-3 text-small text-ink-secondary">
        {t("landing.callCaption")}
      </figcaption>
    </figure>
  );
}

/**
 * Landing page, written like an editorial page rather than a template: a left-aligned serif
 * headline, the scam call as a transcript, numbered steps on hairline rules (no card grid),
 * large figures, the story in two columns, and one closing call to action. Phones: one column.
 */
function Landing() {
  const { t, ready, data } = useStore();
  usePageTitle(t("app.name"));
  const steps = [
    { tt: t("landing.how1t"), d: t("landing.how1") },
    { tt: t("landing.how2t"), d: t("landing.how2") },
    { tt: t("landing.how3t"), d: t("landing.how3") },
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
            "grid gap-10 pt-8 pb-12 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-20",
          )}
        >
          <div className="lg:col-span-7">
            <p className="text-small font-semibold text-trust">
              <BuiltInNepal />
            </p>
            <h1 className="mt-3 text-display font-bold lg:text-hero">{t("landing.headline")}</h1>
            <p className="mt-4 lg:max-w-prose">{t("landing.sub")}</p>
            <div className="mt-6 grid gap-3 lg:flex lg:flex-wrap">
              {start}
              <Button asChild variant="secondary" icon={Play} className="lg:w-auto lg:px-6">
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

        {/* How it works: numbered steps on hairline rules. */}
        <section aria-labelledby="how" className="border-t border-line bg-surface py-12 lg:py-16">
          <div className={WIDE}>
            <h2 id="how" className="text-h1 font-bold">
              {t("landing.howTitle")}
            </h2>
            <ol className="mt-8 grid gap-8 lg:grid-cols-3 lg:gap-12">
              {steps.map((s, i) => (
                <li key={s.tt} className="min-w-0 border-t-2 border-ink pt-4">
                  <span aria-hidden="true" className="font-display text-hero font-bold text-trust">
                    {i + 1}
                  </span>
                  <p className="mt-2 font-semibold">{s.tt}</p>
                  <p className="mt-1 text-ink-secondary">{s.d}</p>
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

        {/* Meet Sita: the story, then with and without SafeCall side by side. */}
        <section aria-labelledby="story" className="border-t border-line bg-surface py-12 lg:py-16">
          <div className={WIDE}>
            <h2 id="story" className="text-h1 font-bold">
              {t("landing.storyTitle")}
            </h2>
            <p className="mt-4 text-h2 lg:max-w-3xl">{t("landing.story")}</p>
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
                variant="secondary"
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
