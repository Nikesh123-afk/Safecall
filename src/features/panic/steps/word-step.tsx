import type { CSSProperties } from "react";
import { Lock, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/features/family/store";
import { graceWord } from "@/features/security/safeword";
import { SecretReveal } from "@/features/security/components/secret-reveal";
import { useSafeword } from "@/features/security/use-safeword";
import { formatTime } from "@/lib/i18n";
import type { PanicFlow } from "../use-panic-flow";
import { BreathCircle, Decisions, StepLayout, StepTitle } from "../components/flow-parts";
import { buzz } from "../buzz";

/**
 * Step 1: "Breathe. Ask the caller for today's family word." The word is on screen for
 * checking, hidden until tapped. A third button covers the classic trick: the caller asks
 * for the word instead of saying it.
 */
export function WordStep({ flow }: { flow: PanicFlow }) {
  const { t, data, lang, now } = useStore();
  const { word } = useSafeword();
  // Just after the switch at 00:00 UTC, the caller may still have yesterday's word in mind.
  const grace = data.circle ? graceWord(data.circle.seed, now) : null;
  return (
    <StepLayout
      actions={
        <>
          <Decisions onPass={() => flow.answerWord(true)} onFail={() => flow.answerWord(false)} />
          <Button
            variant="ghost"
            icon={ShieldAlert}
            className="text-on-color hover:bg-trust-hover"
            onClick={() => {
              buzz();
              flow.callerAskedForWord();
            }}
          >
            {t("panic.askedMe")}
          </Button>
        </>
      }
    >
      <div className="flex items-center gap-3">
        <BreathCircle />
        <StepTitle>{t("panic.breathe")}</StepTitle>
      </div>
      <p className="text-instruction font-semibold text-on-color">{t("panic.ask")}</p>
      <div className="rounded-card bg-surface p-3 shadow-card">
        <div className="flex items-center gap-2">
          <Lock className="size-5 shrink-0 text-trust" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-small font-semibold text-ink">{t("panic.neverSay")}</p>
        </div>
        {/* Hidden until Linda taps: a scammer may say "I forgot, read it to me", and a word in
            big letters on screen is easy to read out by mistake. */}
        <SecretReveal
          className="mt-2"
          style={{ "--chars": word.length } as CSSProperties}
          secret={word}
          secretLang="en"
          showLabel={t("panic.showWord")}
          hideLabel={t("panic.hideWord")}
          hiddenLabel={t("panic.hidden")}
          secretClassName="text-safeword-fit font-bold tracking-safeword text-trust"
          testId="panic-safeword"
        >
          {grace && (
            <p className="text-small text-ink-secondary">
              {t("panic.graceWord", {
                time: formatTime(lang, grace.until),
                word: grace.word,
              })}
            </p>
          )}
        </SecretReveal>
      </div>
    </StepLayout>
  );
}
