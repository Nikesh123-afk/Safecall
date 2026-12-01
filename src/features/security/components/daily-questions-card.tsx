import { ShieldAlert, Sparkles } from "lucide-react";
import { useStore } from "@/features/family/store";
import { useDailyQuestions, useSafeword } from "@/features/security/use-safeword";
import { SecretReveal } from "./secret-reveal";

/** The 5 questions on the Vault: each answer hidden until tapped, like the family word. */
export function DailyQuestionsCard() {
  const { t } = useStore();
  const { changeTime } = useSafeword();
  const items = useDailyQuestions();
  if (!items.length) return null;
  return (
    <section aria-labelledby="dq" className="space-y-3" data-testid="daily-questions">
      <h2 id="dq" className="flex items-center gap-2 text-h2 font-bold">
        <Sparkles className="shrink-0 text-trust" aria-hidden="true" />
        {t("daily.title")}
      </h2>
      <p className="text-small text-ink-secondary">{t("daily.desc", { time: changeTime })}</p>
      <p className="text-small">{t("daily.howUse")}</p>
      <ol className="grid gap-3">
        {items.map((it, i) => (
          <li key={it.id} className="rounded-card border border-line bg-surface p-4 shadow-card">
            <p className="font-semibold">
              {i + 1}. {it.q}
            </p>
            <SecretReveal
              className="mt-2"
              secret={it.a}
              secretLang="en"
              showLabel={t("panic.showAnswer")}
              hideLabel={t("panic.hideAnswer")}
              hiddenLabel={t("panic.answerHidden")}
              secretClassName="text-h2 font-bold text-trust"
              testId="daily-answer"
            />
          </li>
        ))}
      </ol>
      <p className="flex items-start gap-2 text-small font-semibold text-caution">
        <ShieldAlert className="size-5 shrink-0" aria-hidden="true" />
        {t("daily.caution")}
      </p>
    </section>
  );
}
