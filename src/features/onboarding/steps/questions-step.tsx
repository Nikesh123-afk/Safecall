import { CheckCircle2, Lightbulb, Lock, XCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { INPUT } from "@/components/ui/form-styles";
import { Message } from "@/components/ui/message";
import { useStore } from "@/features/family/store";
import { isWeakAnswer } from "@/features/security/safeword";
import type { Onboarding } from "../use-onboarding";
import { NavButtons, StepForm, StepTitle } from "../components/step-parts";

/**
 * Step 4: three private questions only the family can answer, the backup when a caller
 * doesn't know the word. Good-vs-bad tips come first; an answer that is easy to look up
 * (a year, a short word) gets a gentle warning but is never blocked.
 */
export function QuestionsStep({ w }: { w: Onboarding }) {
  const { t } = useStore();
  const { errors, qa } = w;
  // "Fill all 3" error: mark exactly the empty boxes instead of showing one message.
  const missing = errors["qa"] === t("onboarding.qaErr");
  return (
    <StepForm onSubmit={() => void w.submitQuestions()}>
      <StepTitle>{t("onboarding.s4title")}</StepTitle>
      <p>{t("onboarding.s4text")}</p>
      <div className="space-y-2 rounded-card border-2 border-trust bg-trust-tint p-4">
        <p className="flex items-center gap-2 font-bold">
          <Lightbulb className="shrink-0 text-trust" aria-hidden="true" />
          {t("onboarding.tipTitle")}
        </p>
        <p className="flex gap-2">
          <CheckCircle2 className="shrink-0 text-safe" aria-hidden="true" />
          <span>{t("onboarding.tipGood")}</span>
        </p>
        <p className="flex gap-2">
          <XCircle className="shrink-0 text-danger" aria-hidden="true" />
          <span>{t("onboarding.tipBad")}</span>
        </p>
      </div>
      {qa.map((x, i) => (
        <Card key={i} className="space-y-4">
          <Field
            label={t("onboarding.q", { n: i + 1 })}
            help={t("onboarding.qHelp")}
            {...(missing && !x.q.trim() ? { error: t("onboarding.qMissing") } : {})}
          >
            {(id, d) => (
              <input
                id={id}
                aria-describedby={d}
                aria-invalid={missing && !x.q.trim()}
                value={x.q}
                onChange={(e) => w.editQa(i, "q", e.target.value)}
                placeholder={t(`onboarding.q${i + 1}ph`)}
                className={INPUT}
                maxLength={120}
              />
            )}
          </Field>
          <Field
            label={t("onboarding.a", { n: i + 1 })}
            help={t("onboarding.aHelp")}
            {...(missing && !x.a.trim() ? { error: t("onboarding.aMissing") } : {})}
          >
            {(id, d) => (
              <input
                id={id}
                aria-describedby={d}
                aria-invalid={missing && !x.a.trim()}
                value={x.a}
                onChange={(e) => w.editQa(i, "a", e.target.value)}
                placeholder={t("onboarding.aph")}
                className={INPUT}
                maxLength={80}
                autoComplete="off"
              />
            )}
          </Field>
          {isWeakAnswer(x.a) && (
            <Message tone="caution" role="status">
              {t("onboarding.weakAnswer")}
            </Message>
          )}
        </Card>
      ))}
      {/* Any other error (e.g. saving failed) shows once, under the questions. */}
      {errors["qa"] && !missing && <Message tone="danger">{errors["qa"]}</Message>}
      <NavButtons
        onBack={() => w.setStep(3)}
        label={t("onboarding.saveVault")}
        icon={Lock}
        loading={w.saving}
      />
    </StepForm>
  );
}
