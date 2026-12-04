import type { CSSProperties } from "react";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/features/family/store";
import { graceWord } from "@/features/security/safeword";
import { SecretReveal } from "@/features/security/components/secret-reveal";
import { useSafeword } from "@/features/security/use-safeword";
import { formatTime } from "@/lib/i18n";
import type { PanicFlow } from "../use-panic-flow";
import {
  AskPanel,
  BreathCircle,
  CautionPanel,
  Decisions,
  StepLayout,
  StepTitle,
} from "../components/step-parts";
import { buzz } from "../haptics";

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
            variant="outline"
            icon={ShieldAlert}
            className="border-danger text-danger hover:bg-danger-tint"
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
      <AskPanel label={t("panic.askLabel")}>{t("panic.askLine")}</AskPanel>
      <CautionPanel>{t("panic.neverSay")}</CautionPanel>
      <div className="rounded-card border border-line bg-surface p-4 shadow-card short:p-3">
        {/* Hidden until Linda taps: a scammer may say "I forgot, read it to me", and a word in
            big letters on screen is easy to read out by mistake. */}
        <SecretReveal
          label={t("panic.checkWord")}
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
