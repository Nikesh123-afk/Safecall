/*
 * Building blocks of the safety check. Design rules for this flow: the user is panicking on a
 * live call, phone in one hand. One instruction per screen, no scrolling on 360x640 (and 320
 * wide), decisions in the bottom 40% (thumb zone) as 64px buttons, instructions 24px and at
 * most 12 words.
 */
import { useState, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/features/family/store";
import { cn } from "@/lib/utils";
import { buzz } from "../buzz";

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

/** Calm, deep-blue full screen behind steps 1-2: night-time quiet, not alarm. */
export function CalmBackdrop() {
  return <div aria-hidden="true" className="fixed inset-0 -z-10 bg-trust" />;
}

/** Content on top, decisions pinned to the bottom (thumb zone). Slides in on each step. */
export function StepLayout({ children, actions }: { children: ReactNode; actions: ReactNode }) {
  return (
    <div className="animate-eg-slide-in flex flex-1 flex-col gap-3 pb-4">
      <div className="space-y-3">{children}</div>
      <div className="mt-auto grid gap-3 pt-2">{actions}</div>
    </div>
  );
}

/** The step's only h1, white on the calm blue screen. Takes focus when the step opens. */
export function StepTitle({ children }: { children: ReactNode }) {
  return (
    <h1 id="panic-title" tabIndex={-1} className="text-h1 font-bold text-on-color outline-hidden">
      {children}
    </h1>
  );
}

/** "They said it correctly" / "They could not say it": the two big answers on steps 1-2. */
export function Decisions({ onPass, onFail }: { onPass: () => void; onFail: () => void }) {
  const { t } = useStore();
  return (
    <>
      <Button
        variant="safe"
        icon={Check}
        className="min-h-16"
        onClick={() => {
          buzz();
          onPass();
        }}
      >
        {t("panic.knew")}
      </Button>
      <Button
        variant="danger"
        icon={X}
        className="min-h-16"
        onClick={() => {
          buzz();
          onFail();
        }}
      >
        {t("panic.didnt")}
      </Button>
    </>
  );
}

/** One 4-second breath beside the heading, then it rests. Tap to stop it. Never blocks. */
export function BreathCircle() {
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
