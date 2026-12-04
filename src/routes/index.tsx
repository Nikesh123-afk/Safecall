import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Check, LogIn, Play, Shield } from "lucide-react";
import { PAGE } from "@/components/layout/page-width";
import { TopBar } from "@/components/layout/top-bar";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/ui/logo";
import { useStore } from "@/features/family/store";
import { syncEnabled } from "@/features/family/sync";
import { usePageTitle } from "@/hooks/use-page-title";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "SafeCall",
      "Is it really your family calling? Check a scary call in under a minute with a daily family word, whether it's a cloned voice, a hacked WhatsApp or a fake embassy call.",
      { share: true },
    ),
  component: Welcome,
});

const SMALL_LINK =
  "inline-flex min-h-12 items-center rounded-button px-2 text-small font-semibold text-trust underline underline-offset-4 hover:bg-trust-tint";

/**
 * The app's first screen, like a mobile app's welcome screen: logo, one promise, three
 * reassurances, and the actions at the bottom in thumb reach. No scrolling on a normal phone.
 * A phone that already has a family opens Home straight away, like an installed app.
 */
function Welcome() {
  const { t, ready, data } = useStore();
  const navigate = useNavigate();
  usePageTitle(t("app.name"));
  useEffect(() => {
    if (ready && data.circle) navigate({ to: "/home", replace: true });
  }, [ready, data.circle, navigate]);

  const trust = [t("landing.trust1"), t("landing.trust2"), t("landing.trust3")];

  return (
    <div className="app-frame flex min-h-dvh flex-col bg-canvas">
      <TopBar />
      <main
        id="main"
        className={cn(PAGE, "animate-eg-fade-in flex flex-1 flex-col gap-8 pt-8 pb-safe")}
      >
        <div className="space-y-5">
          <LogoMark className="size-20" />
          <h1 className="text-display font-bold">{t("landing.headline")}</h1>
          <p className="text-ink-secondary">{t("landing.sub")}</p>
          <ul className="space-y-2 font-semibold">
            {trust.map((l) => (
              <li key={l} className="flex items-center gap-2">
                <Check className="size-5 shrink-0 text-safe" aria-hidden="true" />
                {l}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-auto space-y-3 pb-4">
          <Button asChild variant="trust" icon={Shield}>
            <Link to="/onboarding">{t("landing.protect")}</Link>
          </Button>
          <Button asChild variant="outline" icon={Play}>
            <Link to="/demo">{t("landing.seeHow")}</Link>
          </Button>
          {syncEnabled && (
            <Button asChild variant="ghost" icon={LogIn}>
              <Link to="/account" search={{ mode: "login" }}>
                {t("account.haveAccount")}
              </Link>
            </Button>
          )}
          <nav aria-label={t("landing.more")} className="flex flex-wrap justify-center pt-2">
            <Link to="/about" className={SMALL_LINK}>
              {t("landing.about")}
            </Link>
            <Link to="/help" className={SMALL_LINK}>
              {t("help.title")}
            </Link>
            <Link to="/report" className={SMALL_LINK}>
              {t("landing.report")}
            </Link>
          </nav>
          <p className="flex items-center justify-center gap-2 text-small text-ink-secondary">
            {t("landing.footerBuilt")}
            <img src="/nepal-flag.svg" alt="" width="12" height="16" className="shrink-0" />
          </p>
        </div>
      </main>
    </div>
  );
}
