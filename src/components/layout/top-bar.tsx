import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, FlaskConical, WifiOff } from "lucide-react";
import { LogoMark } from "@/components/ui/logo";
import { useToast } from "@/components/ui/toast";
import { LangSwitcher } from "@/components/layout/lang-switcher";
import { PAGE } from "@/components/layout/page-width";
import { useOnline } from "@/hooks/use-online";
import { useStore } from "@/features/family/store";
import { cn } from "@/lib/utils";

/** Slim caution banner while offline: reassures that the family word still works. */
function OfflineBanner() {
  const { t } = useStore();
  const online = useOnline();
  if (online) return null;
  return (
    <div role="status" className="bg-caution-tint text-ink">
      <p className={cn(PAGE, "flex items-center gap-2 py-1 text-small font-semibold")}>
        <WifiOff className="size-5 shrink-0 text-caution" aria-hidden="true" />
        {t("offline.banner")}
      </p>
    </div>
  );
}

/**
 * "DEMO MODE — no real data stored". Lives inside the sticky TopBar, so it is the first thing
 * on every page and stays on screen while scrolling. Caution colour + icon + words.
 */
function DemoBanner() {
  const { demo, t, exitDemo } = useStore();
  const navigate = useNavigate();
  const toast = useToast();
  if (!demo) return null;
  return (
    <div role="status" className="border-b-2 border-caution bg-caution-tint text-ink">
      <div className={cn(PAGE, "flex items-center gap-3 pr-2")}>
        <p className="flex min-w-0 flex-1 items-center gap-2 py-1 text-small font-semibold">
          <FlaskConical className="hidden shrink-0 text-caution xs:block" aria-hidden="true" />
          {t("demoBanner.text")}
        </p>
        <button
          type="button"
          onClick={() => {
            exitDemo();
            navigate({ to: "/" });
            // The real app looks different (no family yet): say so, and say what to do next.
            toast(t("demoBanner.closed"));
          }}
          className="pressable min-h-12 min-w-12 shrink-0 rounded-button px-2 text-small font-semibold text-trust underline underline-offset-4 hover:bg-trust-tint"
        >
          {t("demoBanner.exit")}
        </button>
      </div>
    </div>
  );
}

/**
 * Compact header: logo left, language pill right.
 * `night`: navy, flowing into the navy block at the top of Home.
 * `back`: a back arrow to the welcome screen, for visitors without a family (About, Help).
 */
export function TopBar({ night = false, back = false }: { night?: boolean; back?: boolean }) {
  const { t } = useStore();
  return (
    <header
      className={cn(
        "sticky top-0 z-20",
        night ? "bg-night text-on-color" : "border-b border-line bg-surface",
      )}
    >
      <div aria-hidden="true" className="dhaka-band" />
      <OfflineBanner />
      <DemoBanner />
      <div className={cn(PAGE, "flex flex-wrap items-center justify-between gap-3 pt-2 pb-1")}>
        {back && (
          <Link
            to="/"
            aria-label={t("common.back")}
            className="pressable -ml-3 flex size-12 shrink-0 items-center justify-center rounded-button hover:bg-trust-tint"
          >
            <ChevronLeft className="size-6" aria-hidden="true" />
          </Link>
        )}
        {/* With a back arrow there is no room for the name on a phone: the logo stands alone. */}
        <Link
          to="/"
          className={cn("flex min-h-12 min-w-0 items-center gap-2", back && "-ml-2 mr-auto")}
          aria-label={t("app.name")}
        >
          <LogoMark className="size-10 shrink-0" />
          <span
            className={cn("hidden truncate text-h2 font-bold", back ? "lg:inline" : "xs:inline")}
          >
            {t("app.name")}
          </span>
        </Link>
        <LangSwitcher dark={night} />
      </div>
    </header>
  );
}
