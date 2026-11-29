import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { btnClass } from "@/components/eg/Shell";
import { InstallBanner } from "@/components/eg/Bits";
import { useStore } from "@/lib/store";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/safe-outcome")({
  head: () => pageHead("It's really them", "The caller passed the family check."),
  component: SafeOutcome,
});

function SafeOutcome() {
  const { t } = useStore();
  useEffect(() => document.getElementById("safe-title")?.focus(), []);
  return (
    <main
      id="main"
      className="flex min-h-screen flex-col items-center justify-center bg-success px-5 py-10 text-center text-success-foreground"
    >
      <svg viewBox="0 0 120 120" className="animate-eg-pop h-36 w-36" aria-hidden="true">
        <circle cx="60" cy="60" r="54" fill="var(--success-foreground)" opacity="0.18" />
        <circle cx="60" cy="60" r="42" fill="var(--success-foreground)" />
        <path
          d="m40 62 14 14 28-30"
          stroke="var(--success)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
      <h1
        id="safe-title"
        tabIndex={-1}
        className="mt-6 max-w-md text-[2.2rem] font-black leading-tight outline-hidden"
      >
        {t("safe.title")}
      </h1>
      <p className="mt-4 max-w-md text-lg">{t("safe.note")}</p>
      <div className="mt-8 w-full max-w-md">
        <Link to="/home" className={btnClass("muted", "min-h-16")}>
          {t("common.returnHome")}
        </Link>
        <div className="text-left text-foreground">
          <InstallBanner />
        </div>
      </div>
    </main>
  );
}
