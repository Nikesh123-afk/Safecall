import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InstallBanner } from "@/components/layout/install-banner";
import { useStore } from "@/features/family/store";
import { usePageTitle } from "@/hooks/use-page-title";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/safe-outcome")({
  head: () => pageHead("It's really them", "The caller passed the family check."),
  // partial: they answered the backup question but did not know the word.
  validateSearch: (s: Record<string, unknown>): { partial?: true } =>
    [true, 1, "true", "1"].includes(s["partial"] as never) ? { partial: true } : {},
  component: SafeOutcome,
});

/** Calm green screen: big check, heading in the safe colour, body text in ink (14:1). */
function SafeOutcome() {
  const { t } = useStore();
  const { partial } = Route.useSearch();
  useEffect(() => document.getElementById("safe-title")?.focus(), []);
  usePageTitle(t("safe.title"));
  return (
    <main
      id="main"
      className="animate-eg-fade-in flex min-h-screen flex-col items-center justify-center bg-safe-tint px-5 py-12 text-center text-ink"
    >
      <svg viewBox="0 0 120 120" className="animate-eg-pop size-32" aria-hidden="true">
        <circle cx="60" cy="60" r="54" fill="var(--safe)" opacity="0.15" />
        <circle cx="60" cy="60" r="42" fill="var(--safe)" />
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
        className="mt-6 max-w-content text-display font-bold text-safe outline-hidden"
      >
        {t(partial ? "safe.partialTitle" : "safe.title")}
      </h1>
      <p className="mt-4 max-w-content">{t(partial ? "safe.partialNote" : "safe.note")}</p>
      <div className="mt-8 w-full max-w-content">
        <Button asChild variant="safe" icon={Home}>
          <Link to="/home">{t("safe.back")}</Link>
        </Button>
        <InstallBanner />
      </div>
    </main>
  );
}
