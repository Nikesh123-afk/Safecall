import { useEffect, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { BottomNav } from "@/components/layout/bottom-nav";
import { PAGE } from "@/components/layout/page-width";
import { OfflineBanner, TopBar } from "@/components/layout/top-bar";
import { useStore } from "@/features/family/store";
import { cn } from "@/lib/utils";

/** Loading placeholder shaped like a typical screen (title, big block, two cards). No motion. */
function ScreenSkeleton() {
  const { t } = useStore();
  return (
    <div className="space-y-6 pt-3" aria-busy="true">
      <p className="sr-only" role="status">
        {t("common.loading")}
      </p>
      <div className="h-9 w-2/3 rounded-button bg-line" aria-hidden="true" />
      <div className="h-32 rounded-card bg-line" aria-hidden="true" />
      <div className="h-24 rounded-card bg-line" aria-hidden="true" />
      <div className="h-24 rounded-card bg-line" aria-hidden="true" />
    </div>
  );
}

/**
 * Every app screen. A phone without a family of its own gets the sample family (Linda's)
 * right here, so the link always opens the same app and never a separate visitor page.
 * `bare`: full-screen, no header, no bottom nav (the panic flow draws its own top bar).
 * On laptops, desktops and tablets the whole app sits inside a phone frame (DeviceFrame).
 * `hero`: a full-width navy block under a navy header (Home's greeting and scary-call button).
 * Only Home has a header; other screens start with their own title, like the design.
 * `back`: a back arrow to More, for the screens opened from there (Vault, Report, Help, About).
 */
export function AppShell({
  children,
  nav = true,
  bare = false,
  hero,
  back = false,
}: {
  children: ReactNode;
  nav?: boolean;
  bare?: boolean;
  hero?: ReactNode;
  back?: boolean;
}) {
  const { t, ready, data, startDemo } = useStore();
  useEffect(() => {
    if (ready && !data.circle) startDemo();
  }, [ready, data.circle, startDemo]);
  const body = ready && data.circle ? children : <ScreenSkeleton />;

  if (bare)
    return (
      <div className="min-h-app">
        <main id="main" className={cn(PAGE, "pb-safe flex min-h-app flex-col overflow-x-clip")}>
          {body}
        </main>
      </div>
    );

  return (
    <div className="min-h-app bg-canvas">
      {hero ? <TopBar night /> : <OfflineBanner />}
      <main
        id="main"
        className={cn("animate-eg-fade-in", nav ? "pb-32" : "pb-8", !hero && cn(PAGE, "pt-4"))}
      >
        {!hero && back && (
          <Link
            to="/more"
            className="pressable -ml-3 mb-2 flex min-h-12 w-fit items-center gap-1 rounded-button pr-3 font-semibold text-ink hover:bg-trust-tint"
          >
            <ChevronLeft className="size-6" aria-hidden="true" />
            {t("nav.more")}
          </Link>
        )}
        {hero ? (
          <>
            {ready && data.circle && hero}
            <div className={cn(PAGE, "pt-5")}>{body}</div>
          </>
        ) : (
          body
        )}
      </main>
      {nav && <BottomNav />}
    </div>
  );
}
