import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { AlertTriangle, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

/** How long a revealed secret stays on screen before it hides itself. */
export const AUTO_HIDE_MS = 10_000;

/**
 * A secret (the family word, a backup answer) that is hidden until tapped. Someone may be looking
 * at the screen, and a scammer may say "I forgot, read it to me", so it never sits there open:
 * - hidden by default, shown as dots;
 * - one 48px Show / Hide button with an eye icon and a word (never an icon alone);
 * - hides itself after 10 seconds (a line counts down; it stands still under reduced motion);
 * - hides when the phone locks or the app goes to the background.
 * Leaving the screen unmounts it, so it is hidden again next time.
 *
 * Labels come in as props, so the component needs no store and is easy to test.
 */
export function SecretReveal({
  secret,
  showLabel,
  hideLabel,
  hiddenLabel,
  caution,
  className,
  style,
  secretClassName,
  secretLang,
  testId,
  children,
}: {
  secret: string;
  showLabel: string;
  hideLabel: string;
  /** Read out by screen readers in place of the dots. */
  hiddenLabel: string;
  /** Warning shown while the secret is visible. */
  caution?: string;
  className?: string;
  /** For CSS variables the secret's size depends on (e.g. --chars for text-safeword-fit). */
  style?: CSSProperties;
  /** Size and colour of the secret text. */
  secretClassName?: string;
  /** "en" for the family word (Latin letters); left out for answers typed in any language. */
  secretLang?: string;
  testId?: string;
  /** Extra lines shown only while revealed (e.g. yesterday's word during the grace window). */
  children?: ReactNode;
}) {
  const [shown, setShown] = useState(false);
  const id = useId();

  // Auto-hide after a few seconds.
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(false), AUTO_HIDE_MS);
    return () => clearTimeout(timer);
  }, [shown]);

  // Hide when the phone locks or another app comes to the front.
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") setShown(false);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  return (
    <div className={cn("space-y-2", className)} style={style}>
      {/* The secret gets the full width (big words must not wrap); the button sits under it. */}
      <div id={id} aria-live="polite">
        {shown ? (
          <p lang={secretLang} className={secretClassName} data-testid={testId}>
            {secret}
          </p>
        ) : (
          <p className={cn(secretClassName, "text-ink-secondary")}>
            <span className="sr-only">{hiddenLabel}</span>
            <span aria-hidden="true">• • • • •</span>
          </p>
        )}
      </div>
      <button
        type="button"
        aria-pressed={shown}
        aria-controls={id}
        onClick={() => setShown((v) => !v)}
        className="pressable flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-button border-2 border-trust bg-surface px-4 font-semibold text-trust hover:bg-trust-tint"
      >
        {shown ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        {shown ? hideLabel : showLabel}
      </button>
      {shown && (
        <>
          {/* Countdown to auto-hide. Decorative: the button already says Hide. */}
          <div aria-hidden="true" className="h-1 overflow-hidden rounded-chip bg-line">
            <div
              className="animate-eg-countdown h-full origin-left bg-trust motion-reduce:animate-none"
              style={{ animationDuration: `${AUTO_HIDE_MS}ms` }}
            />
          </div>
          {caution && (
            <p className="flex items-start gap-2 text-small font-semibold text-caution">
              <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              {caution}
            </p>
          )}
          {children}
        </>
      )}
    </div>
  );
}
