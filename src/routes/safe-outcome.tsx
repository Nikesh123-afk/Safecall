import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { Home, Info, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InstallBanner } from "@/components/layout/install-banner";
import { PAGE } from "@/components/layout/page-width";
import { useStore } from "@/features/family/store";
import { usePageTitle } from "@/hooks/use-page-title";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/safe-outcome")({
  head: () => pageHead("It's really them", "The caller passed the family check."),
  // partial: they answered the backup question but did not know the word.
  validateSearch: (s: Record<string, unknown>): { partial?: true } =>
    [true, 1, "true", "1"].includes(s["partial"] as never) ? { partial: true } : {},
  component: SafeOutcome,
});

/**
 * Calm green screen: Close at the top, the big check and the heading in the middle, the
 * call-back advice in a white card, and "Back to home" in the thumb zone.
 */
function SafeOutcome() {
  const { t } = useStore();
  const { partial } = Route.useSearch();
  useEffect(() => document.getElementById("safe-title")?.focus(), []);
  usePageTitle(t("safe.title"));
  return (
    <div className="app-frame min-h-dvh bg-safe-tint text-ink">
      <main
        id="main"
        className={cn(
          PAGE,
          "animate-eg-fade-in flex min-h-dvh flex-col gap-6 pt-2 pb-[calc(2rem+env(safe-area-inset-bottom))]",
        )}
      >
        <Link
          to="/home"
          className="pressable flex min-h-12 w-fit items-center gap-2 rounded-button px-3 font-semibold hover:bg-surface"
        >
          <X aria-hidden="true" />
          {t("common.close")}
        </Link>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <svg viewBox="0 0 120 120" className="animate-eg-pop size-28" aria-hidden="true">
            <circle cx="60" cy="60" r="56" fill="var(--safe)" opacity="0.15" />
            <circle cx="60" cy="60" r="44" fill="var(--safe)" />
            <path
              d="m40 62 14 14 28-30"
              stroke="var(--on-color)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
          <h1
            id="safe-title"
            tabIndex={-1}
            className="text-display font-bold text-safe outline-hidden"
          >
            {t(partial ? "safe.partialTitle" : "safe.title")}
          </h1>
        </div>
        <p className="flex items-start gap-3 rounded-button border border-line bg-surface p-4 text-left shadow-card">
          <Info className="mt-1 size-5 shrink-0 text-trust" aria-hidden="true" />
          {t(partial ? "safe.partialNote" : "safe.note")}
        </p>
        <div>
          <Button asChild variant="safe" icon={Home}>
            <Link to="/home">{t("safe.back")}</Link>
          </Button>
          <InstallBanner />
        </div>
      </main>
    </div>
  );
}
