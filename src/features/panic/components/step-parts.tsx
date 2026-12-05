/*
 * Building blocks of the safety check. Design rules for this flow: the user is panicking on a
 * live call, phone in one hand. One instruction per screen, no scrolling on 360x640 (and 320
 * wide), decisions in the bottom 40% (thumb zone) as 64px buttons, instructions 24px and at
 * most 12 words.
 */
import { useState, type ReactNode } from "react";
import { AlertTriangle, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/features/family/store";
import { cn } from "@/lib/utils";
import { buzz } from "../haptics";

/** A red wave sweeps the screen as /panic opens, continuing the tap on Home. Never blocks taps. */
export function ArrivalWave() {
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

/** Calm, warm off-white full screen behind steps 1-2: quiet, not alarm. */
export function CalmBackdrop() {
  return <div aria-hidden="true" className="fixed inset-0 -z-10 bg-canvas" />;
}

/** Content on top, decisions pinned to the bottom (thumb zone). Slides in on each step. */
export function StepLayout({ children, actions }: { children: ReactNode; actions: ReactNode }) {
  return (
    <div className="animate-eg-slide-in flex flex-1 flex-col gap-3 pb-4 short:gap-2 short:pb-3">
      <div className="space-y-3 short:space-y-2">{children}</div>
      <div className="mt-auto grid gap-3 pt-2 short:gap-2">{actions}</div>
    </div>
  );
}

/** The step's only h1. Takes focus when the step opens. */
export function StepTitle({ children }: { children: ReactNode }) {
  return (
    <h1 id="panic-title" tabIndex={-1} className="text-h1 font-bold text-ink outline-hidden">
      {children}
    </h1>
  );
}

/** What to ask, in a blue panel: a small label, then the words to say, large. */
export function AskPanel({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-1 rounded-panel bg-trust-tint p-4 short:p-3">
      <p className="text-small font-semibold text-trust">{label}</p>
      <div className="text-instruction font-bold text-ink short:text-h2">{children}</div>
    </div>
  );
}

/** A warning in an amber panel: icon + words. */
export function CautionPanel({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-3 rounded-button bg-caution-tint p-4 text-small font-semibold text-caution short:px-3 short:py-2">
      <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}

/** The big answer tiles: icon above the words, side by side. */
const TILE = "min-h-20 flex-col gap-1 rounded-panel px-2 short:min-h-16 short:[&>svg]:hidden";

/** The two big answers: "They said it / They couldn't" on step 1, "Correct / Wrong" on step 2. */
export function Decisions({
  onPass,
  onFail,
  pass = "panic.knew",
  fail = "panic.didnt",
}: {
  onPass: () => void;
  onFail: () => void;
  pass?: string;
  fail?: string;
}) {
  const { t } = useStore();
  return (
    <div className="grid grid-cols-2 gap-3">
      <Button
        variant="safe"
        icon={Check}
        className={TILE}
        onClick={() => {
          buzz();
          onPass();
        }}
      >
        {t(pass)}
      </Button>
      <Button
        variant="danger"
        icon={X}
        className={TILE}
        onClick={() => {
          buzz();
          onFail();
        }}
      >
        {t(fail)}
      </Button>
    </div>
  );
}

/** One 4-second breath beside the heading, then it rests. Tap to stop it. Never blocks. */
export function BreathCircle() {
  const [skipped, setSkipped] = useState(false);
  return (
    <span
      aria-hidden="true"
      onClick={() => setSkipped(true)}
      className="relative flex size-14 shrink-0 items-center justify-center short:size-12"
    >
      <span
        className={cn(
          "absolute inset-0 rounded-chip border-4 border-trust bg-trust-tint",
          !skipped && "animate-eg-breathe-once",
        )}
      />
      <span className="relative size-3 rounded-chip bg-trust" />
    </span>
  );
}

/** Step number shown inside a verdict button, in place of its icon, so the order is clear. */
export function StepNumber(n: number, outline = false) {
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
