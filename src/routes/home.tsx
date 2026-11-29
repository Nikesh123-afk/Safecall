import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, btnClass } from "@/components/eg/Shell";
import { MemberRow, SafewordCard } from "@/components/eg/Bits";
import { useStore } from "@/lib/store";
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
 * The scary-call button. A ripple starts where the finger lands (on pointer down, so it shows
 * before the finger lifts), and navigation is never held back for it. /panic is preloaded while
 * Home is on screen, so the tap opens it instantly, even on a slow connection.
 */
function PanicButton() {
  const { t } = useStore();
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; size: number }[]>([]);
  return (
    <Link
      to="/panic"
      preload="render"
      className="animate-eg-panic shadow-panic relative flex min-h-[160px] w-full touch-manipulation flex-col items-center justify-center gap-1 overflow-hidden rounded-3xl bg-primary px-4 py-5 text-center text-primary-foreground active:animate-none active:scale-[0.98]"
      aria-describedby="panic-sub"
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
          className="animate-eg-ripple pointer-events-none absolute rounded-full bg-white"
          style={{ left: rp.x, top: rp.y, width: rp.size, height: rp.size }}
          onAnimationEnd={() => setRipples((rs) => rs.filter((x) => x.id !== rp.id))}
        />
      ))}
      <span aria-hidden="true" className="relative text-[2rem]">
        🚨
      </span>
      <span className="relative text-[1.45rem] font-black leading-tight">{t("home.panic")}</span>
      <span id="panic-sub" className="relative text-base font-semibold">
        {t("home.panicSub")}
      </span>
    </Link>
  );
}

function HomeScreen() {
  const { t, me, data, checkIn } = useStore();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const first = (me?.name ?? "").split(" ")[0] ?? "";
  return (
    <div className="space-y-5">
      <h1 className="text-[1.75rem] font-black leading-tight">
        🙏 {t("home.greeting", { name: first })}
      </h1>

      {/* Placed directly under the greeting so it sits in the top third, within thumb reach. */}
      <div className="panic-zone mt-2!">
        <PanicButton />
      </div>

      <SafewordCard />

      <section aria-labelledby="circle-title" className="space-y-3">
        <h2 id="circle-title" className="text-[1.5rem] font-extrabold">
          {t("home.circleTitle")}
        </h2>
        {data.members.length <= 1 && <p className="text-muted-foreground">{t("home.noMembers")}</p>}
        <ul className="grid gap-3">
          {[...data.members]
            .sort((a, b) => Number(!!a.isMe) - Number(!!b.isMe))
            .map((m) => (
              <MemberRow key={m.id} m={m} />
            ))}
        </ul>
      </section>

      <button
        type="button"
        disabled={busy}
        className={btnClass("success", "min-h-16")}
        onClick={async () => {
          setBusy(true);
          try {
            await checkIn();
            setDone(true);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? t("common.saving") : t("home.checkIn")}
      </button>
      <p role="status" className="min-h-6 text-center font-semibold text-success">
        {done ? t("home.checkedIn") : ""}
      </p>
    </div>
  );
}
