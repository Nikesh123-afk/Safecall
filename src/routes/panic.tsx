import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { useStore } from "@/features/family/store";
import { FlowBar } from "@/features/panic/components/flow-bar";
import { ArrivalWave, CalmBackdrop } from "@/features/panic/components/flow-parts";
import { QuestionStep } from "@/features/panic/steps/question-step";
import { VerdictStep } from "@/features/panic/steps/verdict-step";
import { WordStep } from "@/features/panic/steps/word-step";
import { usePanicFlow } from "@/features/panic/use-panic-flow";
import { usePageTitle } from "@/hooks/use-page-title";
import { pageHead } from "@/lib/seo";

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

/**
 * /panic: the 3-step safety check used during a scary call (word → question → verdict).
 * The steps and their rules live in src/features/panic; this page only picks the step.
 */
function Panic() {
  const { t } = useStore();
  const flow = usePanicFlow();
  usePageTitle(t("titles.panic"));

  return (
    <>
      {/* Outside the sliding step: a transformed parent would trap the fixed backdrop. */}
      {flow.step < 3 && <CalmBackdrop />}
      <FlowBar step={flow.step} />
      {flow.step === 1 && <WordStep flow={flow} />}
      {flow.step === 2 && <QuestionStep flow={flow} />}
      {flow.step === 3 && <VerdictStep flow={flow} />}
    </>
  );
}
