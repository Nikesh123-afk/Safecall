import { createFileRoute, Link } from "@tanstack/react-router";
import { TopBar, btnClass } from "@/components/eg/Shell";
import { LogoMark } from "@/components/eg/Logo";
import { useStore } from "@/lib/store";
import { pageHead } from "@/lib/seo";
import { GITHUB_URL } from "@/lib/links";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "SafeCall",
      "Your family's voice is no longer proof. SafeCall stops AI voice-clone scam calls with a daily family word.",
      { share: true },
    ),
  component: Landing,
});

export function SiteFooter() {
  const { t } = useStore();
  return (
    <footer className="mt-12 border-t border-border bg-card px-4 py-8">
      <div className="mx-auto max-w-xl space-y-3 text-center">
        <p className="text-lg font-bold">{t("landing.footerBuilt")}</p>
        <p className="text-muted-foreground">{t("landing.footerPrivacy")}</p>
        <ul className="flex flex-wrap justify-center gap-x-2 gap-y-1 font-semibold">
          <li>
            <Link
              to="/about"
              className="inline-flex min-h-14 items-center px-3 text-secondary underline underline-offset-4"
            >
              {t("landing.about")}
            </Link>
          </li>
          <li>
            <Link
              to="/about"
              hash="privacy"
              className="inline-flex min-h-14 items-center px-3 text-secondary underline underline-offset-4"
            >
              {t("landing.privacy")}
            </Link>
          </li>
          <li>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-14 items-center px-3 text-secondary underline underline-offset-4"
            >
              {t("landing.github")}
            </a>
          </li>
          <li>
            <Link
              to="/report"
              className="inline-flex min-h-14 items-center px-3 text-secondary underline underline-offset-4"
            >
              {t("landing.report")}
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}

function Landing() {
  const { t, ready, data } = useStore();
  const stats = [
    { v: "$16B", l: t("landing.stat1") },
    { v: "47%", l: t("landing.stat2") },
    { v: t("landing.stat3v"), l: t("landing.stat3") },
  ];
  const how = [
    { i: "🔒", tt: t("landing.how1t"), d: t("landing.how1") },
    { i: "🚨", tt: t("landing.how2t"), d: t("landing.how2") },
    { i: "✅", tt: t("landing.how3t"), d: t("landing.how3") },
  ];
  return (
    <div className="min-h-screen">
      <TopBar />
      <main id="main" className="mx-auto max-w-xl px-4">
        <section className="pt-8 pb-6 text-center">
          <LogoMark className="animate-eg-float mx-auto h-24 w-24" />
          <h1 className="mt-4 text-[2.1rem] font-black leading-tight">{t("landing.headline")}</h1>
          <p className="mt-4 text-lg text-muted-foreground">{t("landing.sub")}</p>
          <div className="mt-6 grid gap-3">
            {ready && data.circle ? (
              <Link to="/home" className={btnClass("primary", "min-h-16")}>
                {t("landing.continueHome")}
              </Link>
            ) : (
              <Link to="/onboarding" className={btnClass("primary", "min-h-16")}>
                🛡️ {t("landing.protect")}
              </Link>
            )}
            <Link to="/demo" className={btnClass("secondary", "min-h-16")}>
              ▶️ {t("landing.demo")}
            </Link>
          </div>
        </section>

        <section aria-labelledby="stats" className="py-6">
          <h2 id="stats" className="text-[1.6rem] font-extrabold">
            {t("landing.statsTitle")}
          </h2>
          <ul className="mt-4 grid gap-3">
            {stats.map((s) => (
              <li
                key={s.v}
                className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-soft"
              >
                <span className="text-[1.8rem] font-black text-primary">{s.v}</span>
                <span className="min-w-0">{s.l}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-base text-muted-foreground">{t("landing.statsNote")}</p>
        </section>

        <section aria-labelledby="story" className="py-6">
          <h2 id="story" className="text-[1.6rem] font-extrabold">
            {t("landing.storyTitle")}
          </h2>
          <p className="mt-3">{t("landing.story")}</p>
          <div className="mt-4 grid gap-3">
            <div className="rounded-2xl border-l-8 border-brand-red bg-primary-soft p-4">
              <p className="font-extrabold text-primary">❌ {t("landing.withoutTitle")}</p>
              <p className="mt-1">{t("landing.without")}</p>
            </div>
            <div className="rounded-2xl border-l-8 border-brand-green bg-success-soft p-4">
              <p className="font-extrabold text-success">✅ {t("landing.withTitle")}</p>
              <p className="mt-1">{t("landing.with")}</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="how" className="py-6">
          <h2 id="how" className="text-[1.6rem] font-extrabold">
            {t("landing.howTitle")}
          </h2>
          <ol className="mt-4 grid gap-3">
            {how.map((h, i) => (
              <li
                key={h.tt}
                className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-2xl border border-border bg-card p-4 shadow-soft"
              >
                <span
                  aria-hidden="true"
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary-soft text-3xl"
                >
                  {h.i}
                </span>
                <div className="min-w-0">
                  <p className="text-lg font-bold">
                    {i + 1}. {h.tt}
                  </p>
                  <p className="text-muted-foreground">{h.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
