import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import {
  Check,
  Eye,
  EyeOff,
  FlaskConical,
  Lock,
  Phone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Siren,
  X,
} from "lucide-react";
import { AppShell, Message, usePageTitle } from "@/components/eg/Shell";
import { Button } from "@/components/eg/Button";
import { InstallBanner, useSafeword } from "@/components/eg/Bits";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/eg/Toast";
import { formatTime } from "@/lib/i18n";
import { graceWord } from "@/lib/safeword";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/panic")({
  head: () =>
    pageHead(
      "Safety check",
      "Three calm steps to check whether a scary call is really your family.",
    ),
  component: () => (
    <AppShell bare>
      <ArrivalWave />
      <Panic />
    </AppShell>
  ),
});

/*
 * Design rules for this flow: the user is panicking on a live call, phone in one hand.
 * One instruction per screen, no scrolling on 360x640 (and 320 wide), decisions in the bottom
 * 40% (thumb zone) as 64px buttons, instructions 24px and at most 12 words.
 */

/** Short buzz on each decision tap, where the phone supports it. */
function buzz() {
  try {
    navigator.vibrate?.(30);
  } catch {
    /* not supported: no feedback needed */
  }
}

/** A red wave sweeps the screen as /panic opens, continuing the tap on Home. Never blocks taps. */
function ArrivalWave() {
  const [done, setDone] = useState(false);
  if (done) return null;
  return (
    <div
      aria-hidden="true"
      className="animate-eg-wave pointer-events-none fixed inset-0 z-40 bg-danger"
      onAnimationEnd={() => setDone(true)}
    />
  );
}

/** Top bar: Exit (asks first), the demo chip if in demo mode, and "1 / 3" with 3 segments. */
function FlowBar({ step }: { step: number }) {
  const { t, demo } = useStore();
  // Steps 1-2 sit on the calm blue screen; the verdict (3) on the light red one.
  const dark = step < 3;
  const navigate = useNavigate();
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="ghost"
            icon={X}
            className={cn("w-auto px-3 no-underline", dark && "text-on-color hover:bg-trust-hover")}
          >
            {t("panic.exit")}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("panic.leaveTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("panic.leaveText")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="trust">{t("panic.stay")}</AlertDialogCancel>
            <AlertDialogAction variant="secondary" onClick={() => navigate({ to: "/home" })}>
              {t("panic.leave")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {demo && (
        <span className="flex items-center gap-1 rounded-chip border-2 border-caution bg-caution-tint px-3 text-small font-semibold text-ink">
          <FlaskConical className="size-4 shrink-0 text-caution" aria-hidden="true" />
          {t("demoBanner.chip")}
        </span>
      )}
      <div
        className="flex items-center gap-2"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={3}
        aria-valuenow={step}
        aria-label={t("common.stepOf", { n: step, total: 3 })}
      >
        <div className="flex gap-1" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={cn(
                "h-2 w-5 rounded-chip",
                n <= step
                  ? dark
                    ? "bg-on-color"
                    : "bg-trust"
                  : dark
                    ? "bg-trust-hover"
                    : "bg-line",
              )}
            />
          ))}
        </div>
        <span
          className={cn(
            "text-small font-semibold",
            dark ? "text-trust-tint" : "text-ink-secondary",
          )}
          aria-hidden="true"
        >
          {step} / 3
        </span>
      </div>
    </div>
  );
}

/** Calm, deep-blue full screen behind steps 1-2: night-time quiet, not alarm. */
function CalmBackdrop() {
  return <div aria-hidden="true" className="fixed inset-0 -z-10 bg-trust" />;
}

/** Content on top, decisions pinned to the bottom (thumb zone). Slides in on each step. */
function StepLayout({ children, actions }: { children: ReactNode; actions: ReactNode }) {
  return (
    <div className="animate-eg-slide-in flex flex-1 flex-col gap-3 pb-4">
      <div className="space-y-3">{children}</div>
      <div className="mt-auto grid gap-3 pt-2">{actions}</div>
    </div>
  );
}

/** One 4-second breath beside the heading, then it rests. Tap to stop it. Never blocks. */
function BreathCircle() {
  const [skipped, setSkipped] = useState(false);
  return (
    <span
      aria-hidden="true"
      onClick={() => setSkipped(true)}
      className="relative flex size-14 shrink-0 items-center justify-center"
    >
      <span
        className={cn(
          "absolute inset-0 rounded-chip border-4 border-on-color bg-trust-hover",
          !skipped && "animate-eg-breathe-once",
        )}
      />
      <span className="relative size-3 rounded-chip bg-on-color" />
    </span>
  );
}

function Panic() {
  const { t, data, ago, lang, now, demo, synced, warnFamily } = useStore();
  const navigate = useNavigate();
  const toast = useToast();
  const [step, setStep] = useState(1);
  // Step 1's answer. A correct word alone is never enough: a leaked word must not pass the
  // check, so every caller also gets a backup question.
  const [wordOk, setWordOk] = useState(false);
  const [hungUp, setHungUp] = useState(false);
  const [warned, setWarned] = useState(false);
  const [warning, setWarning] = useState(false);
  const grace = data.circle ? graceWord(data.circle.seed, now) : null;
  // Hidden until Sita taps: a scammer may say "I forgot, read it to me", and a word in big
  // letters on screen is easy to read out by mistake. The caller must always say it first.
  const [hideWord, setHideWord] = useState(true);
  // "They asked ME for the word": a real family member never does, so it goes straight to scam.
  const [askedMe, setAskedMe] = useState(false);
  const { word } = useSafeword();
  // Start on a random vault question; "Ask a different question" moves to the next one.
  const [qIndex, setQIndex] = useState(() =>
    Math.floor(Math.random() * Math.max(1, data.vault.length)),
  );
  const question = data.vault.length ? data.vault[qIndex % data.vault.length] : undefined;
  const others = data.members.filter((m) => !m.isMe);
  const latest = [...others].sort((a, b) => (b.lastCheckIn ?? 0) - (a.lastCheckIn ?? 0))[0];
  const callee = latest ?? others[0];
  const firstName = (name: string) => name.split(" ")[0] ?? name;
  usePageTitle(t("titles.panic"));

  useEffect(() => {
    document.getElementById("panic-title")?.focus();
  }, [step]);

  const decide = (fn: () => void) => () => {
    buzz();
    fn();
  };
  // Passed the question: "It's really them". If they missed the word, the safe screen says to
  // call back on the saved number first (a real caller whose phone is broken, journey D).
  const passed = decide(() =>
    navigate({ to: "/safe-outcome", search: wordOk ? {} : { partial: true } }),
  );
  const afterWord = (ok: boolean) => () => {
    buzz();
    setWordOk(ok);
    // No backup questions saved: the word is all we have.
    if (!data.vault.length && ok) {
      navigate({ to: "/safe-outcome", search: { partial: true } });
      return;
    }
    setStep(2);
  };
  const warn = async () => {
    setWarning(true);
    try {
      const r = await warnFamily();
      setWarned(true);
      toast(t(r === "demo" ? "panic.warnedDemo" : "panic.warned"));
    } catch {
      toast(t("panic.warnFail"));
    } finally {
      setWarning(false);
    }
  };
  const decisions = (onFail: () => void, onPass: () => void = passed) => (
    <>
      <Button variant="safe" icon={Check} className="min-h-16" onClick={onPass}>
        {t("panic.knew")}
      </Button>
      <Button variant="primary" icon={X} className="min-h-16" onClick={decide(onFail)}>
        {t("panic.didnt")}
      </Button>
    </>
  );

  return (
    <>
      {/* Outside the sliding step: a transformed parent would trap the fixed backdrop. */}
      {step < 3 && <CalmBackdrop />}
      <FlowBar step={step} />

      {step === 1 && (
        <StepLayout
          key="s1"
          actions={
            <>
              {decisions(afterWord(false), afterWord(true))}
              <Button
                variant="ghost"
                icon={ShieldAlert}
                className="text-on-color hover:bg-trust-hover"
                onClick={decide(() => {
                  setAskedMe(true);
                  setStep(3);
                })}
              >
                {t("panic.askedMe")}
              </Button>
            </>
          }
        >
          <div className="flex items-center gap-3">
            <BreathCircle />
            <h1
              id="panic-title"
              tabIndex={-1}
              className="text-h1 font-bold text-on-color outline-hidden"
            >
              {t("panic.breathe")}
            </h1>
          </div>
          <p className="text-instruction font-semibold text-on-color">{t("panic.ask")}</p>
          <div className="rounded-card bg-surface p-3 shadow-card">
            <div className="flex items-center gap-2">
              <Lock className="size-5 shrink-0 text-trust" aria-hidden="true" />
              <p className="min-w-0 flex-1 text-small font-semibold text-ink">
                {t("panic.neverSay")}
              </p>
              {!hideWord && (
                <button
                  type="button"
                  onClick={() => setHideWord(true)}
                  aria-label={t("panic.hideWord")}
                  title={t("panic.hideWord")}
                  className="pressable flex size-12 shrink-0 items-center justify-center rounded-button text-trust hover:bg-trust-tint"
                >
                  <EyeOff aria-hidden="true" />
                </button>
              )}
            </div>
            {hideWord ? (
              <Button
                variant="secondary"
                icon={Eye}
                className="mt-2"
                onClick={() => setHideWord(false)}
              >
                {t("panic.showWord")}
              </Button>
            ) : (
              <p
                lang="en"
                className="text-safeword-fit font-bold tracking-safeword text-trust"
                style={{ "--chars": word.length } as CSSProperties}
                data-testid="panic-safeword"
              >
                {word}
              </p>
            )}
            {grace && !hideWord && (
              <p className="text-small text-ink-secondary">
                {t("panic.graceWord", {
                  time: formatTime(lang, grace.until),
                  word: grace.word,
                })}
              </p>
            )}
          </div>
        </StepLayout>
      )}

      {step === 2 && (
        <StepLayout
          key="s2"
          actions={
            question ? (
              decisions(() => setStep(3))
            ) : (
              <Button
                variant="primary"
                icon={X}
                className="min-h-16"
                onClick={decide(() => setStep(3))}
              >
                {t("panic.didnt")}
              </Button>
            )
          }
        >
          <h1
            id="panic-title"
            tabIndex={-1}
            className="text-h1 font-bold text-on-color outline-hidden"
          >
            {t(wordOk ? "panic.q2titleOk" : "panic.q2title")}
          </h1>
          {question ? (
            <div className="rounded-card bg-surface p-4 shadow-card">
              <p className="text-instruction font-semibold">“{question.q}”</p>
              <div className="my-3 flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 bg-line" />
              </div>
              <p className="text-small font-semibold text-ink-secondary">
                {t("panic.correctAnswer")}
              </p>
              <p className="text-h1 font-bold text-safe">{question.a}</p>
            </div>
          ) : (
            <div className="rounded-card bg-caution-tint p-4">
              <Message tone="caution" role="status" className="text-ink">
                {t("panic.noVault")}
              </Message>
            </div>
          )}
          {data.vault.length > 1 && (
            <Button
              variant="ghost"
              icon={RefreshCw}
              className="w-auto px-3 text-on-color hover:bg-trust-hover"
              onClick={() => setQIndex((i) => i + 1)}
            >
              {t("panic.otherQuestion")}
            </Button>
          )}
        </StepLayout>
      )}

      {step === 3 && (
        <>
          {/* Danger tint behind the whole verdict screen. */}
          <div aria-hidden="true" className="fixed inset-0 -z-10 bg-danger-tint" />
          <div className="animate-eg-slide-in flex flex-1 flex-col gap-2 pb-2">
            <div className="flex items-center gap-3">
              <ShieldAlert className="size-10 shrink-0 text-danger" aria-hidden="true" />
              <h1
                id="panic-title"
                tabIndex={-1}
                className="text-h1 font-bold text-danger outline-hidden"
              >
                {t("panic.scam")}
              </h1>
            </div>
            {askedMe && <p className="font-semibold text-ink">{t("panic.askedMeWhy")}</p>}

            <div className="rounded-card border-2 border-safe bg-safe-tint p-3">
              {latest && latest.lastCheckIn !== null ? (
                <>
                  <p className="flex items-start gap-2 font-semibold">
                    <ShieldCheck className="shrink-0 text-safe" aria-hidden="true" />
                    <span>
                      {t("panic.checkedIn", {
                        name: firstName(latest.name),
                        ago: ago(latest.lastCheckIn),
                      })}
                      {latest.place ? ` · ${latest.place}` : ""}
                    </span>
                  </p>
                  <p className="text-small text-ink">{t("panic.safeNote")}</p>
                </>
              ) : (
                <p className="flex items-start gap-2 font-semibold">
                  <Phone className="shrink-0 text-safe" aria-hidden="true" />
                  <span>
                    {callee
                      ? t("panic.confirmCall", { name: firstName(callee.name) })
                      : t("panic.noCheckin")}
                  </span>
                </p>
              )}
            </div>

            <ol className="mt-auto grid gap-3" aria-label={t("panic.doInOrder")}>
              <li>
                {/* After hanging up, the same place offers "Warn my family" (synced or demo). */}
                {hungUp && (synced || demo) && !warned ? (
                  <Button
                    variant="primary"
                    icon={Siren}
                    className="min-h-16"
                    loading={warning}
                    onClick={decide(() => void warn())}
                  >
                    {t("panic.warn")}
                  </Button>
                ) : hungUp ? (
                  <Message
                    tone="safe"
                    className="min-h-16 items-center rounded-button border-2 border-safe bg-surface px-3"
                  >
                    {t(warned ? "panic.warned" : "panic.hangupDone")}
                  </Message>
                ) : (
                  <Button
                    variant="primary"
                    icon={StepNumber(1)}
                    className="min-h-16"
                    onClick={decide(() => {
                      setHungUp(true);
                      if (synced || demo) toast(t("panic.hangupDone"));
                    })}
                  >
                    {t("panic.hangup")}
                  </Button>
                )}
              </li>
              {callee?.phone ? (
                <li>
                  <Button
                    asChild
                    variant="trust"
                    icon={StepNumber(2)}
                    className="min-h-16"
                    onClick={buzz}
                  >
                    <a href={`tel:${callee.phone}`}>
                      {t("panic.callReal", { name: firstName(callee.name) })}
                    </a>
                  </Button>
                </li>
              ) : (
                callee && (
                  <li className="flex min-h-16 items-center gap-3 rounded-button border-2 border-line bg-surface px-3 text-small">
                    {t("panic.noNumber", { name: callee.name })}
                  </li>
                )
              )}
              <li>
                <Button
                  asChild
                  variant="secondary"
                  icon={StepNumber(callee?.phone ? 3 : 2, true)}
                  className="min-h-16"
                  onClick={buzz}
                >
                  <Link to="/report">{t("panic.report")}</Link>
                </Button>
              </li>
            </ol>

            <Message tone="caution" role="status" className="text-small text-ink">
              {t("panic.never")}
            </Message>
            <InstallBanner />
          </div>
        </>
      )}
    </>
  );
}

/** Step number shown inside a verdict button, in place of its icon, so the order is clear. */
function StepNumber(n: number, outline = false) {
  return function StepNumberBadge() {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-chip text-small font-bold",
          outline ? "bg-trust text-on-color" : "bg-surface text-ink",
        )}
      >
        {n}
      </span>
    );
  };
}
