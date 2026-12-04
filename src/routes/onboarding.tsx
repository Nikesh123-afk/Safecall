import { createFileRoute } from "@tanstack/react-router";
import { PAGE } from "@/components/layout/page-width";
import { TopBar } from "@/components/layout/top-bar";
import { ProgressDots } from "@/components/ui/progress-dots";
import { useStore } from "@/features/family/store";
import { useOnboarding } from "@/features/onboarding/use-onboarding";
import { DoneStep } from "@/features/onboarding/steps/done-step";
import { FamilyStep } from "@/features/onboarding/steps/family-step";
import { ProfileStep } from "@/features/onboarding/steps/profile-step";
import { QuestionsStep } from "@/features/onboarding/steps/questions-step";
import { WelcomeStep } from "@/features/onboarding/steps/welcome-step";
import { usePageTitle } from "@/hooks/use-page-title";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/onboarding")({
  head: () =>
    pageHead(
      "Set up your family",
      "Create or join your SafeCall family circle and set up your private vault questions.",
    ),
  component: Onboarding,
});

/**
 * /onboarding: the 5-step setup wizard. The steps and their rules live in
 * src/features/onboarding; this page only shows the progress bar and the current step.
 */
function Onboarding() {
  const { t } = useStore();
  const w = useOnboarding();
  usePageTitle(t("titles.onboarding"));

  return (
    <div className="app-frame min-h-screen bg-canvas">
      <TopBar />
      <main id="main" className={cn(PAGE, "animate-eg-fade-in space-y-6 py-6")}>
        <ProgressDots step={w.step} total={5} />
        {w.step === 1 && <WelcomeStep w={w} />}
        {w.step === 2 && <ProfileStep w={w} />}
        {w.step === 3 && <FamilyStep w={w} />}
        {w.step === 4 && <QuestionsStep w={w} />}
        {w.step === 5 && <DoneStep w={w} />}
      </main>
    </div>
  );
}
