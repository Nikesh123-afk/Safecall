import { RefreshCw, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { useStore } from "@/features/family/store";
import { SecretReveal } from "@/features/security/components/secret-reveal";
import type { PanicFlow } from "../use-panic-flow";
import { Decisions, StepLayout, StepTitle } from "../components/flow-parts";
import { buzz } from "../buzz";

/**
 * Step 2: one backup question, with its answer hidden until tapped. Asked even when the word
 * was right. With no questions at all (no family questions and no family key), the only way
 * forward is "They could not say it".
 */
export function QuestionStep({ flow }: { flow: PanicFlow }) {
  const { t } = useStore();
  const { question } = flow;
  return (
    <StepLayout
      actions={
        question ? (
          <Decisions
            onPass={() => flow.answerQuestion(true)}
            onFail={() => flow.answerQuestion(false)}
          />
        ) : (
          <Button
            variant="danger"
            icon={X}
            className="min-h-16"
            onClick={() => {
              buzz();
              flow.answerQuestion(false);
            }}
          >
            {t("panic.didnt")}
          </Button>
        )
      }
    >
      <StepTitle>{t(flow.wordOk ? "panic.q2titleOk" : "panic.q2title")}</StepTitle>
      {question ? (
        <div className="rounded-card bg-surface p-4 shadow-card">
          {question.daily && (
            <p className="mb-1 flex items-center gap-1 text-small font-semibold text-trust">
              <Sparkles className="size-4 shrink-0" aria-hidden="true" />
              {t("daily.tag")}
            </p>
          )}
          <p className="text-instruction font-semibold">“{question.q}”</p>
          <div className="my-3 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-line" />
          </div>
          <p className="text-small font-semibold text-ink-secondary">{t("panic.correctAnswer")}</p>
          {/* Keyed by question, so "Ask a different question" hides the answer again. */}
          <SecretReveal
            key={question.id}
            secret={question.a}
            // Today's SafeCall answers are English words in every language, like the family word.
            {...(question.daily && { secretLang: "en" })}
            showLabel={t("panic.showAnswer")}
            hideLabel={t("panic.hideAnswer")}
            hiddenLabel={t("panic.answerHidden")}
            caution={t("reveal.caution")}
            secretClassName="text-h1 font-bold text-safe"
            testId="panic-answer"
          />
        </div>
      ) : (
        <div className="rounded-card bg-caution-tint p-4">
          <Message tone="caution" role="status" className="text-ink">
            {t("panic.noVault")}
          </Message>
        </div>
      )}
      {flow.canSwitchQuestion && (
        <Button
          variant="ghost"
          icon={RefreshCw}
          className="w-auto px-3 text-on-color hover:bg-trust-hover"
          onClick={flow.nextQuestion}
        >
          {t("panic.otherQuestion")}
        </Button>
      )}
    </StepLayout>
  );
}
