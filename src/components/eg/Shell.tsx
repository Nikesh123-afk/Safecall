import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Home,
  KeyRound,
  Users,
  WifiOff,
  type LucideProps,
} from "lucide-react";
import { LogoMark } from "./Logo";
import { LangSwitcher } from "./LangSwitcher";
import { useStore } from "@/lib/store";
import { useToast } from "./Toast";
import { cn } from "@/lib/utils";

/** Page width and side padding, shared by header, content, footer and bottom nav. */
export const PAGE = "mx-auto w-full max-w-content px-5";

/** Landing page only: same as PAGE on phones, widening to 1120px on desktop. */
export const WIDE = "mx-auto w-full max-w-content px-5 lg:max-w-wide lg:px-8";

/** Sets the browser tab title in the current language, e.g. "Safety check · SafeCall". */
export function usePageTitle(title: string) {
  const { t } = useStore();
  const app = t("app.name");
  useEffect(() => {
    document.title = title && title !== app ? `${title} · ${app}` : app;
  }, [title, app]);
}

/** True while the phone has no network. Starts true on the server (no banner flash). */
export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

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

/** Compact header: logo left, language pill right. */
export function TopBar({ wide = false }: { wide?: boolean }) {
  const { t } = useStore();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div aria-hidden="true" className="dhaka-band" />
      <OfflineBanner />
      <DemoBanner />
      <div
        className={cn(
          wide ? WIDE : PAGE,
          "flex flex-wrap items-center justify-between gap-3 pt-2 pb-1",
        )}
      >
        <Link
          to="/"
          className="flex min-h-12 min-w-0 items-center gap-2"
          aria-label={t("app.name")}
        >
          <LogoMark className="size-10 shrink-0" />
          <span className="hidden truncate text-h2 font-bold xs:inline">{t("app.name")}</span>
        </Link>
        <LangSwitcher />
      </div>
    </header>
  );
}

/** 4 tabs, icon + label always visible, 64px tall, active = trust colour + bold label. */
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
      className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface"
    >
      <ul className="mx-auto grid max-w-content grid-cols-4 gap-3 px-2">
        {items.map(({ to, label, Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex min-h-16 flex-col items-center justify-center rounded-button px-1 text-small font-normal text-ink-secondary hover:bg-canvas"
              activeProps={{
                className: "bg-trust-tint font-bold text-trust",
                "aria-current": "page",
              }}
            >
              <Icon aria-hidden="true" />
              <span className="max-w-full truncate">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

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
 */
export function AppShell({
  children,
  nav = true,
  bare = false,
}: {
  children: ReactNode;
  nav?: boolean;
  bare?: boolean;
}) {
  const { ready, data } = useStore();
  const navigate = useNavigate();
  useEffect(() => {
    if (ready && !data.circle) navigate({ to: "/", replace: true });
  }, [ready, data.circle, navigate]);
  const body = ready && data.circle ? children : <ScreenSkeleton />;

  if (bare)
    return (
      <main id="main" className={cn(PAGE, "flex min-h-dvh flex-col overflow-x-clip")}>
        {body}
      </main>
    );

  return (
    <div className="min-h-screen bg-canvas">
      <TopBar />
      <main id="main" className={cn(PAGE, "animate-eg-fade-in pt-3", nav ? "pb-32" : "pb-8")}>
        {body}
      </main>
      {nav && <BottomNav />}
    </div>
  );
}

/** Consistent page header: the page's only h1 plus a one-line description. */
export function PageHeader({ title, desc }: { title: string; desc: string }) {
  return (
    <div>
      <h1 className="text-h1 font-bold">{title}</h1>
      <p className="mt-1 text-ink-secondary">{desc}</p>
    </div>
  );
}

/** Empty state: large friendly icon, one sentence, one action. */
export function EmptyState({
  Icon,
  title,
  text,
  action,
}: {
  Icon: ComponentType<LucideProps>;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-card border-2 border-dashed border-line bg-surface p-6 text-center">
      <span className="mx-auto flex size-16 items-center justify-center rounded-chip bg-trust-tint text-trust">
        <Icon className="size-8" aria-hidden="true" />
      </span>
      <p className="mt-3 text-h2 font-bold">{title}</p>
      <p className="mt-1 text-ink-secondary">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Text inputs and selects: 56px tall, 18px text, dark 2px border (7.5:1 against white). */
export const INPUT =
  "min-h-14 w-full rounded-button border-2 border-ink-secondary bg-surface px-4 py-3 text-body text-ink placeholder:text-ink-secondary hover:border-trust aria-invalid:border-danger";

/** Form label above an input. */
export const LABEL = "block font-semibold";

/** Helper text under an input. */
export const HELP = "text-small text-ink-secondary";

const MESSAGE = {
  danger: { Icon: AlertCircle, tone: "text-danger" },
  safe: { Icon: CheckCircle2, tone: "text-safe" },
  caution: { Icon: AlertTriangle, tone: "text-caution" },
} as const;

/**
 * Short inline message (form error, saved, warning): always icon + words, never colour alone.
 * Renders nothing when empty, but keeps `role` so screen readers announce it when it fills in.
 */
export function Message({
  tone,
  role = tone === "danger" ? "alert" : "status",
  id,
  className,
  children,
}: {
  tone: keyof typeof MESSAGE;
  role?: "alert" | "status";
  id?: string;
  className?: string;
  children?: ReactNode;
}) {
  const { Icon, tone: color } = MESSAGE[tone];
  return (
    <p id={id} role={role} className={cn("flex items-start gap-2 font-semibold", color, className)}>
      {children ? (
        <>
          <Icon className="size-6 shrink-0" aria-hidden="true" />
          <span>{children}</span>
        </>
      ) : null}
    </p>
  );
}

/** Plain white card: 16px radius, hairline border, the one shadow. */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn("rounded-card border border-line bg-surface p-4 shadow-card", className)}
    >
      {children}
    </section>
  );
}
