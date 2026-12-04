import { useNavigate } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { BottomNav } from "@/components/layout/bottom-nav";
import { PAGE } from "@/components/layout/page-width";
import { TopBar } from "@/components/layout/top-bar";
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
 * App screens: needs a family circle, otherwise sends the visitor to the landing page.
 * `bare`: full-screen, no header, no bottom nav (the panic flow draws its own top bar).
 * On laptops and desktops every app screen sits in one phone-width column (app-frame).
 * `hero`: a full-width navy block under a navy header (Home's greeting and scary-call button).
 */
export function AppShell({
  children,
  nav = true,
  bare = false,
  hero,
}: {
  children: ReactNode;
  nav?: boolean;
  bare?: boolean;
  hero?: ReactNode;
}) {
  const { ready, data } = useStore();
  const navigate = useNavigate();
  useEffect(() => {
    if (ready && !data.circle) navigate({ to: "/", replace: true });
  }, [ready, data.circle, navigate]);
  const body = ready && data.circle ? children : <ScreenSkeleton />;

  if (bare)
    return (
      <div className="app-frame min-h-dvh">
        <main id="main" className={cn(PAGE, "flex min-h-dvh flex-col overflow-x-clip")}>
          {body}
        </main>
      </div>
    );

  return (
    <div className="app-frame min-h-screen bg-canvas">
      <TopBar night={!!hero} />
      <main
        id="main"
        className={cn("animate-eg-fade-in", nav ? "pb-32" : "pb-8", !hero && cn(PAGE, "pt-3"))}
      >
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
