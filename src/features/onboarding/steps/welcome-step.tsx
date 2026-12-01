import { Plus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/ui/logo";
import { useStore } from "@/features/family/store";
import type { Onboarding } from "../use-onboarding";
import { StepTitle } from "../components/step-parts";

/** Step 1: start a new family circle, or join one a relative already made. */
export function WelcomeStep({ w }: { w: Onboarding }) {
  const { t } = useStore();
  return (
    <div className="space-y-6 text-center">
      <LogoMark className="animate-eg-pop mx-auto size-28" />
      <StepTitle>{t("onboarding.s1title")}</StepTitle>
      <p>{t("onboarding.s1text")}</p>
      <div className="grid gap-3">
        <Button variant="trust" icon={Plus} onClick={() => w.start("create")}>
          {t("onboarding.startNew")}
        </Button>
        <Button variant="outline" icon={Users} onClick={() => w.start("join")}>
          {t("onboarding.joinExisting")}
        </Button>
      </div>
    </div>
  );
}
