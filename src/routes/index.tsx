import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, CheckCircle2, Home, Play, Shield, XCircle } from "lucide-react";
import { CallTranscript } from "@/features/landing/components/call-transcript";
import { HowItWorks } from "@/features/landing/components/how-it-works";
import { WIDE } from "@/components/layout/page-width";
import { SiteFooter } from "@/components/layout/site-footer";
import { TopBar } from "@/components/layout/top-bar";
import { usePageTitle } from "@/hooks/use-page-title";
import { Button } from "@/components/ui/button";
import { useStore } from "@/features/family/store";
import { pageHead } from "@/lib/seo";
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

/**
 * Landing page, written like an editorial page rather than a template: a left-aligned serif
 * headline, the scam call as a transcript, numbered steps on hairline rules (no card grid),
 * large figures, the story in two columns, and one closing call to action. Phones: one column.
 */
function Landing() {
  const { t, ready, data } = useStore();
  usePageTitle(t("app.name"));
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
          {/* The phone picture: desktop only. On a phone, a phone inside a phone looks cluttered. */}
          <div className="hidden lg:col-span-5 lg:block">
            <CallTranscript />
          </div>
        </section>

        {/* How it works: three steps joined by a line, each with a glimpse of the real screen. */}
        <HowItWorks />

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
