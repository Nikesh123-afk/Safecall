import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { BookOpen, Home, KeyRound, Users } from "lucide-react";
import { LogoMark } from "./Logo";
import { LangSwitcher } from "./LangSwitcher";
import { useStore } from "@/lib/store";

/**
 * "DEMO MODE — no real data stored". Lives inside the sticky TopBar, so it is the first thing
 * on every page and stays on screen while scrolling. Kept to one compact row.
 */
function DemoBanner() {
  const { demo, t, exitDemo } = useStore();
  const navigate = useNavigate();
  if (!demo) return null;
  return (
    <div role="status" className="border-b-2 border-brand-amber bg-warning-soft text-warning">
      <div className="mx-auto grid max-w-xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 pl-4 pr-1">
        <p className="min-w-0 py-1 font-bold leading-snug">
          <span aria-hidden="true" className="hidden min-[360px]:inline">
            🧪{" "}
          </span>
          {t("demoBanner.text")}
        </p>
        <button
          type="button"
          onClick={() => {
            exitDemo();
            navigate({ to: "/" });
          }}
          className="min-h-[56px] min-w-[56px] shrink-0 rounded-3xl px-2 font-bold underline underline-offset-4"
        >
          {t("demoBanner.exit")}
        </button>
      </div>
    </div>
  );
}

export function TopBar() {
  const { t } = useStore();
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
      <DemoBanner />
      <div className="mx-auto grid max-w-xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-1">
        <Link
          to="/"
          className="flex min-h-14 min-w-0 items-center gap-2"
          aria-label={t("app.name")}
        >
          <LogoMark className="h-10 w-10 shrink-0" />
          <span className="truncate text-lg font-extrabold tracking-tight min-[360px]:text-xl">
            {t("app.name")}
          </span>
        </Link>
        <LangSwitcher />
      </div>
    </header>
  );
}

function BottomNav() {
  const { t } = useStore();
  const items = [
    { to: "/home" as const, label: t("nav.home"), Icon: Home },
    { to: "/vault" as const, label: t("nav.vault"), Icon: KeyRound },
    { to: "/family" as const, label: t("nav.family"), Icon: Users },
    { to: "/learn" as const, label: t("nav.learn"), Icon: BookOpen },
  ];
  return (
    <nav
      aria-label={t("nav.main")}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-4">
        {items.map(({ to, label, Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 text-sm font-semibold text-muted-foreground"
              activeProps={{
                className: "text-secondary bg-secondary-soft",
                "aria-current": "page",
              }}
            >
              <Icon className="h-6 w-6" aria-hidden="true" />
              <span className="max-w-full truncate">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** App screens: needs a family circle, otherwise sends the visitor to the landing page. */
export function AppShell({ children, nav = true }: { children: ReactNode; nav?: boolean }) {
  const { ready, data, t } = useStore();
  const navigate = useNavigate();
  useEffect(() => {
    if (ready && !data.circle) navigate({ to: "/", replace: true });
  }, [ready, data.circle, navigate]);

  return (
    <div className="min-h-screen bg-background">
      <TopBar />
      <main id="main" className={`mx-auto max-w-xl px-4 pt-3 ${nav ? "pb-28" : "pb-8"}`}>
        {ready && data.circle ? (
          children
        ) : (
          <p className="py-16 text-center text-muted-foreground" role="status">
            {t("common.loading")}
          </p>
        )}
      </main>
      {nav && <BottomNav />}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-border bg-card p-5 shadow-soft ${className}`}>
      {children}
    </section>
  );
}

const BTN = {
  primary: "bg-primary text-primary-foreground",
  secondary: "bg-secondary text-secondary-foreground",
  success: "bg-success text-success-foreground",
  outline: "border-2 border-secondary bg-card text-secondary",
  muted: "bg-muted text-foreground border-2 border-border",
} as const;
export type BtnVariant = keyof typeof BTN;
export const btnClass = (v: BtnVariant = "primary", extra = "") =>
  `inline-flex min-h-14 w-full min-w-0 flex-wrap items-center justify-center gap-2 rounded-3xl text-center break-words px-5 py-3 text-xl font-bold shadow-soft active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${BTN[v]} ${extra}`;
