import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  BellRing,
  Check,
  ChevronRight,
  PhoneIncoming,
  ShieldAlert,
  UserPlus,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { InstallBanner } from "@/components/layout/install-banner";
import { PAGE } from "@/components/layout/page-width";
import { EmptyState } from "@/components/ui/empty-state";
import { Message } from "@/components/ui/message";
import { usePageTitle } from "@/hooks/use-page-title";
import { Button } from "@/components/ui/button";
import { MemberRow } from "@/features/family/components/member-row";
import { SafewordCard } from "@/features/security/components/safeword-card";
import { useToast } from "@/components/ui/toast";
import { useStore } from "@/features/family/store";
import { saveErrorKey } from "@/features/security/vault-crypto";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/home")({
  head: () =>
    pageHead(
      "Home",
      "Your SafeCall home: today's family word, family check-ins and the scary-call button.",
    ),
  component: () => (
    <AppShell hero={<HomeHero />}>
      <HomeScreen />
    </AppShell>
  ),
});

/**
 * The scary-call button: a full-width red card on the navy header, a white circle with the
 * phone icon, a two-line label and a chevron, subtle pulse (none under reduced motion). A ripple starts where the finger lands; navigation is never held
 * back for it. /panic is preloaded while Home is on screen, so the tap opens it instantly.
 */
function PanicButton() {
  const { t } = useStore();
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; size: number }[]>([]);
  return (
    <Link
      to="/panic"
      preload="render"
      className="animate-eg-panic pressable lift-danger relative flex min-h-28 w-full touch-manipulation items-center gap-4 overflow-hidden rounded-card bg-danger p-5 text-on-color hover:bg-danger-hover active:animate-none"
      onPointerDown={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        // Big enough to cover the farthest corner from the touch point.
        const size = 2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
        const id = e.timeStamp;
        setRipples((rs) => [...rs.slice(-2), { id, x, y, size }]);
      }}
    >
      {ripples.map((rp) => (
        <span
          key={rp.id}
          aria-hidden="true"
          className="animate-eg-ripple pointer-events-none absolute rounded-chip bg-surface"
          style={{ left: rp.x, top: rp.y, width: rp.size, height: rp.size }}
          onAnimationEnd={() => setRipples((rs) => rs.filter((x) => x.id !== rp.id))}
        />
      ))}
      <span className="relative flex size-16 shrink-0 items-center justify-center rounded-chip bg-surface text-danger shadow-[0_6px_16px_-6px_rgb(60_0_10/0.5)]">
        <PhoneIncoming className="size-8" aria-hidden="true" />
      </span>
      <span className="relative min-w-0 flex-1 text-left">
        <span className="block text-h2 font-bold">{t("home.panicTitle")}</span>
        <span className="block font-semibold">{t("home.panicTap")}</span>
      </span>
      <ChevronRight className="relative size-6 shrink-0 opacity-90" aria-hidden="true" />
    </Link>
  );
}

/** Banners above the scary-call button: alerts from family, a lost circle, the reminder. */
function Notices() {
  const { t, data, ago, dismissAlert, lostAccess, eraseAll, reminderDue } = useStore();
  const navigate = useNavigate();
  return (
    <>
      {lostAccess && (
        <div className="space-y-3 rounded-card border-2 border-danger bg-danger-tint p-4">
          <Message tone="danger" role="alert" className="text-ink">
            {t(lostAccess === "removed" ? "home.lostRemoved" : "home.lostKey")}
          </Message>
          <Button
            variant="trust"
            icon={UserPlus}
            onClick={() => void eraseAll().then(() => navigate({ to: "/onboarding" }))}
          >
            {t("home.rejoin")}
          </Button>
        </div>
      )}
      {data.alerts.map((a) => (
        <div
          key={a.id}
          role="alert"
          className="flex items-start gap-3 rounded-card border-2 border-danger bg-danger-tint p-4"
        >
          <ShieldAlert className="mt-1 shrink-0 text-danger" aria-hidden="true" />
          <p className="min-w-0 flex-1 font-semibold">
            {t("home.alert", { name: a.fromName, ago: ago(a.at) })}
          </p>
          <button
            type="button"
            onClick={() => dismissAlert(a.id)}
            aria-label={t("home.dismiss")}
            title={t("home.dismiss")}
            className="pressable flex size-12 shrink-0 items-center justify-center rounded-button hover:bg-surface"
          >
            <X aria-hidden="true" />
          </button>
        </div>
      ))}
      {reminderDue && (
        <div className="flex items-start gap-3 rounded-card border-2 border-safe bg-safe-tint p-4">
          <BellRing className="mt-1 shrink-0 text-safe" aria-hidden="true" />
          <p className="font-semibold">{t("home.reminderDue")}</p>
        </div>
      )}
    </>
  );
}

/**
 * The navy block at the top of Home: the greeting, then the big red "scary call" button,
 * within thumb reach in the top third of the screen.
 */
function HomeHero() {
  const { t, me } = useStore();
  const first = (me?.name ?? "").split(" ")[0] ?? "";
  return (
    <div className="rounded-b-[2rem] bg-night pb-6 text-on-color shadow-[0_18px_40px_-24px_rgb(14_22_48/0.8)]">
      <div className={cn(PAGE, "space-y-4 pt-2")}>
        <h1 className="flex flex-col">
          <span className="text-body font-normal text-on-color/75">{t("home.greeting")}</span>
          <span className="text-h1 font-bold">{first}</span>
        </h1>
        <PanicButton />
      </div>
    </div>
  );
}

/**
 * /home: the app's start screen. Under the navy block with the scary-call button: alerts,
 * today's family word, the family at a glance, and the "I'm safe" check-in.
 */
function HomeScreen() {
  const { t, data, checkIn, synced, syncState } = useStore();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  usePageTitle(t("nav.home"));

  const doCheckIn = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await checkIn();
      toast(t("home.checkedIn"));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Notices />

      <SafewordCard />

      <section aria-labelledby="circle-title" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="circle-title" className="text-h2 font-bold">
            {t("home.circleTitle")}
          </h2>
          <Button
            variant="safe"
            icon={Check}
            loading={busy}
            className="min-h-11 w-auto rounded-chip px-4"
            onClick={doCheckIn}
          >
            {t("home.imSafe")}
          </Button>
        </div>
        {data.members.length <= 1 && (
          <EmptyState
            Icon={Users}
            title={t("home.emptyTitle")}
            text={t("home.emptyText")}
            action={
              <Button asChild variant="trust" icon={UserPlus}>
                <Link to="/family">{t("home.inviteFamily")}</Link>
              </Button>
            }
          />
        )}
        <ul className="divide-y divide-line rounded-card border border-line bg-surface px-4 shadow-card">
          {[...data.members]
            .sort((a, b) => Number(!!a.isMe) - Number(!!b.isMe))
            .map((m) => (
              <MemberRow key={m.id} m={m} />
            ))}
        </ul>
      </section>

      <div className="space-y-2">
        {failed && <Message tone="danger">{t(saveErrorKey())}</Message>}
        {synced && syncState === "offline" && (
          <p className="flex items-start gap-2 text-small text-ink-secondary">
            <WifiOff className="size-5 shrink-0" aria-hidden="true" />
            {t("home.syncOffline")}
          </p>
        )}
      </div>

      <InstallBanner className="mt-0" />
    </div>
  );
}
