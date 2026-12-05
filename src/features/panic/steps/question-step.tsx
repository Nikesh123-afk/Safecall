import { RefreshCw, ShieldAlert, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { useStore } from "@/features/family/store";
import { SecretReveal } from "@/features/security/components/secret-reveal";
import type { PanicFlow } from "../use-panic-flow";
import { AskPanel, Decisions, StepLayout, StepTitle } from "../components/step-parts";
import { buzz } from "../haptics";

/**
 * Step 2: one backup question, with its answer hidden until tapped. Asked even when the word
 * was right. With no questions at all (no family questions and no family key), the only way
 * forward is "They couldn't".
 */
export function QuestionStep({ flow }: { flow: PanicFlow }) {
  const { t } = useStore();
  const { question } = flow;
  return (
    <StepLayout
      actions={
        question ? (
          <>
            <Decisions
              pass="panic.correct"
              fail="panic.wrong"
              onPass={() => flow.answerQuestion(true)}
              onFail={() => flow.answerQuestion(false)}
            />
            <Button
              variant="outline"
              icon={ShieldAlert}
              className="border-danger text-danger hover:bg-danger-tint"
              onClick={() => {
                buzz();
                flow.callerAskedForWord();
              }}
            >
              {t("panic.askedMeAnswer")}
            </Button>
          </>
        ) : (
          <Button
            variant="danger"
            icon={X}
            className="min-h-20 rounded-panel"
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
      <div className="space-y-1">
        <StepTitle>{t(flow.wordOk ? "panic.q2titleOk" : "panic.q2title")}</StepTitle>
        {question && <p className="text-ink-secondary short:hidden">{t("panic.q2sub")}</p>}
      </div>
      {question ? (
        <>
          <AskPanel
            label={
              question.daily ? (
                <span className="flex items-center gap-1">
                  <Sparkles className="size-4 shrink-0" aria-hidden="true" />
                  {t("daily.tag")}
                </span>
              ) : (
                t("panic.askLabel")
              )
            }
          >
            “{question.q}”
          </AskPanel>
          <div className="rounded-card border border-line bg-surface p-4 shadow-card short:p-3">
            {/* Keyed by question, so "Ask a different question" hides the answer again. */}
            <SecretReveal
              key={question.id}
              label={t("panic.correctAnswer")}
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
        </>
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
          className="w-auto px-3"
          onClick={flow.nextQuestion}
        >
          {t("panic.otherQuestion")}
        </Button>
      )}
    </StepLayout>
  );
}
