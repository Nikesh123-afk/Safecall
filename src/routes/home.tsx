import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  BellRing,
  CheckCircle2,
  PhoneIncoming,
  ShieldAlert,
  UserPlus,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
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

export const Route = createFileRoute("/home")({
  head: () =>
    pageHead(
      "Home",
      "Your SafeCall home: today's family word, family check-ins and the scary-call button.",
    ),
  component: () => (
    <AppShell>
      <HomeScreen />
    </AppShell>
  ),
});

/**
 * The scary-call button: full width, 128px, danger colour, two-line label, subtle pulse
 * (none under reduced motion). A ripple starts where the finger lands; navigation is never held
 * back for it. /panic is preloaded while Home is on screen, so the tap opens it instantly.
 */
function PanicButton() {
  const { t } = useStore();
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; size: number }[]>([]);
  return (
    <Link
      to="/panic"
      preload="render"
      className="animate-eg-panic pressable relative flex min-h-32 w-full touch-manipulation items-center gap-4 overflow-hidden rounded-button bg-danger px-5 py-4 text-on-color shadow-card hover:bg-danger-hover active:animate-none"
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
      <span className="relative flex size-16 shrink-0 items-center justify-center rounded-chip bg-danger-hover">
        <PhoneIncoming className="size-9" aria-hidden="true" />
      </span>
      <span className="relative min-w-0 text-left">
        <span className="block text-h2 font-bold">{t("home.panicTitle")}</span>
        <span className="block font-semibold">{t("home.panicTap")}</span>
      </span>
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
 * /home: the app's start screen. The big red "scary call" button comes first (it opens the
 * safety check), then today's family word, the "I'm safe" check-in, and the family at a glance.
 */
function HomeScreen() {
  const { t, me, data, checkIn, synced, syncState } = useStore();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const first = (me?.name ?? "").split(" ")[0] ?? "";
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
      <h1 className="text-h1 font-bold">{t("home.greeting", { name: first })}</h1>
      <Notices />

      {/* Directly under the greeting: top third of the screen, within thumb reach. */}
      <div className="panic-zone mt-2!">
        <PanicButton />
      </div>

      <SafewordCard />

      <section aria-labelledby="circle-title" className="space-y-3">
        <h2 id="circle-title" className="text-h2 font-bold">
          {t("home.circleTitle")}
        </h2>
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
        <ul className="divide-y divide-line rounded-card border border-line bg-surface px-4">
          {[...data.members]
            .sort((a, b) => Number(!!a.isMe) - Number(!!b.isMe))
            .map((m) => (
              <MemberRow key={m.id} m={m} />
            ))}
        </ul>
      </section>

      <div className="space-y-2">
        <Button
          variant="safe"
          icon={CheckCircle2}
          loading={busy}
          className="min-h-16"
          onClick={doCheckIn}
        >
          {t("home.checkIn")}
        </Button>
        {failed && <Message tone="danger">{t(saveErrorKey())}</Message>}
        {synced && syncState === "offline" && (
          <p className="flex items-start gap-2 text-small text-ink-secondary">
            <WifiOff className="size-5 shrink-0" aria-hidden="true" />
            {t("home.syncOffline")}
          </p>
        )}
      </div>
    </div>
  );
}
