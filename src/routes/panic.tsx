import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Lock } from "lucide-react";
import { AppShell, btnClass } from "@/components/eg/Shell";
import { InstallBanner, ProgressDots, useSafeword } from "@/components/eg/Bits";
import { useStore } from "@/lib/store";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/panic")({
  head: () =>
    pageHead(
      "Check this call",
      "Three calm steps to check whether a scary call is really your family.",
    ),
  component: () => (
    <AppShell nav={false}>
      <ArrivalWave />
      <div className="animate-eg-urgent-in">
        <Panic />
      </div>
    </AppShell>
  ),
});

/** A red wave sweeps the screen as /panic opens, continuing the tap on Home. Never blocks taps. */
function ArrivalWave() {
  const [done, setDone] = useState(false);
  if (done) return null;
  return (
    <div
      aria-hidden="true"
      className="animate-eg-wave pointer-events-none fixed inset-0 z-40 bg-primary"
      onAnimationEnd={() => setDone(true)}
    />
  );
}

function Breath() {
  const { t } = useStore();
  const [inhale, setInhale] = useState(true);
  useEffect(() => {
    const id = setInterval(() => setInhale((v) => !v), 4000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="flex flex-col items-center gap-1" aria-hidden="true">
      <div className="relative flex h-32 w-32 items-center justify-center">
        <span className="animate-eg-breathe absolute inset-0 rounded-full bg-secondary-soft ring-4 ring-brand-blue" />
        <span className="relative text-base font-bold text-secondary">
          {inhale ? t("panic.breatheIn") : t("panic.breatheOut")}
        </span>
      </div>
    </div>
  );
}

function Panic() {
  const { t, data, ago } = useStore();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [hungUp, setHungUp] = useState(false);
  const { word } = useSafeword();
  const question = useMemo(() => {
    const v = data.vault;
    return v.length ? v[Math.floor(Math.random() * v.length)] : undefined;
  }, [data.vault]);
  const others = data.members.filter((m) => !m.isMe);
  const latest = [...others].sort((a, b) => (b.lastCheckIn ?? 0) - (a.lastCheckIn ?? 0))[0];
  const callee = latest ?? others[0];

  useEffect(() => {
    document.getElementById("panic-title")?.focus();
  }, [step]);

  if (step === 1)
    return (
      <div className="space-y-4">
        <ProgressDots step={1} total={3} />
        <Breath />
        <h1
          id="panic-title"
          tabIndex={-1}
          className="text-center text-[2.2rem] font-black outline-hidden"
        >
          {t("panic.breathe")}
        </h1>
        <div className="rounded-2xl border-2 border-secondary bg-secondary-soft p-4 text-center">
          <p className="text-xl font-bold">{t("panic.ask")}</p>
          <p className="mt-3 text-base font-semibold text-muted-foreground">
            {t("panic.realWord")}
          </p>
          <p
            className="flex items-center justify-center gap-2 break-all text-[2.6rem] font-black leading-tight text-secondary"
            data-testid="panic-safeword"
          >
            <Lock className="h-8 w-8 shrink-0" aria-hidden="true" /> {word}
          </p>
        </div>
        <div className="grid gap-3">
          <button
            type="button"
            className={btnClass("success", "min-h-16")}
            onClick={() => navigate({ to: "/safe-outcome" })}
          >
            {t("panic.knew")}
          </button>
          <button
            type="button"
            className={btnClass("primary", "min-h-16")}
            onClick={() => setStep(2)}
          >
            ⟶ {t("panic.didnt")}
          </button>
        </div>
      </div>
    );

  if (step === 2)
    return (
      <div className="space-y-4">
        <ProgressDots step={2} total={3} />
        <div aria-hidden="true" className="text-center text-5xl">
          🔍
        </div>
        <h1
          id="panic-title"
          tabIndex={-1}
          className="text-center text-[1.9rem] font-black outline-hidden"
        >
          {t("panic.q2title")}
        </h1>
        {question ? (
          <div className="rounded-2xl border-2 border-secondary bg-card p-4">
            <p className="text-base font-semibold text-muted-foreground">{t("panic.q2ask")}</p>
            <p className="mt-1 text-[1.4rem] font-extrabold">“{question.q}”</p>
            <p className="mt-4 text-base font-semibold text-muted-foreground">
              {t("panic.correctAnswer")}
            </p>
            <p className="text-[1.6rem] font-black text-secondary">{question.a}</p>
          </div>
        ) : (
          <p className="rounded-2xl bg-warning-soft p-4 font-bold text-warning">
            ⚠️ {t("panic.noVault")}
          </p>
        )}
        <div className="grid gap-3">
          {question && (
            <button
              type="button"
              className={btnClass("success", "min-h-16")}
              onClick={() => navigate({ to: "/safe-outcome" })}
            >
              {t("panic.correct")}
            </button>
          )}
          <button
            type="button"
            className={btnClass("primary", "min-h-16")}
            onClick={() => setStep(3)}
          >
            ⟶ {t("panic.wrong")}
          </button>
        </div>
        <p className="text-center text-base text-muted-foreground">{t("panic.uncertain")}</p>
      </div>
    );

  return (
    <div className="space-y-4">
      <ProgressDots step={3} total={3} />
      <div aria-hidden="true" className="animate-eg-pop text-center text-6xl">
        ⚠️
      </div>
      <h1
        id="panic-title"
        tabIndex={-1}
        className="text-center text-[2.4rem] font-black text-primary outline-hidden"
      >
        {t("panic.scam")}
      </h1>
      <p className="text-center text-lg font-semibold">{t("panic.scamSub")}</p>
      {latest && latest.lastCheckIn !== null ? (
        <div className="rounded-2xl border-l-8 border-brand-green bg-success-soft p-4">
          <p className="text-lg font-bold text-success">
            {t("panic.safeCard", {
              name: latest.name.split(" ")[0] ?? latest.name,
              ago: ago(latest.lastCheckIn),
            })}
            {latest.place ? t("panic.safeFrom", { place: latest.place }) : ""}
          </p>
          <p className="text-base text-muted-foreground">{t("panic.safeNote")}</p>
        </div>
      ) : (
        <p className="rounded-2xl bg-secondary-soft p-4 font-semibold">{t("panic.noCheckin")}</p>
      )}
      <div className="grid gap-3">
        <button
          type="button"
          className={btnClass("primary", "min-h-16")}
          onClick={() => setHungUp(true)}
        >
          {t("panic.hangup")}
        </button>
        {hungUp && (
          <p role="status" className="text-center font-bold text-success">
            {t("panic.hangupDone")}
          </p>
        )}
        {callee?.phone ? (
          <a href={`tel:${callee.phone}`} className={btnClass("secondary", "min-h-16")}>
            {t("panic.callReal", { name: callee.name.split(" ")[0] ?? callee.name })}
          </a>
        ) : (
          callee && (
            <p className="text-center text-muted-foreground">
              {t("panic.noNumber", { name: callee.name })}
            </p>
          )
        )}
        <Link to="/report" className={btnClass("muted", "min-h-16")}>
          {t("panic.report")}
        </Link>
      </div>
      <p className="rounded-2xl bg-success p-4 text-center text-lg font-bold text-success-foreground">
        {t("panic.saved")}
      </p>
      <InstallBanner />
    </div>
  );
}
