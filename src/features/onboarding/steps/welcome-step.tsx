import { Link } from "@tanstack/react-router";
import { LogIn, Plus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/ui/logo";
import { useStore } from "@/features/family/store";
import { syncEnabled } from "@/features/family/sync";
import type { Onboarding } from "../use-onboarding";
import { StepTitle } from "../components/step-parts";

/**
 * Step 1: start a new family circle, or join one a relative already made. With sync on, an
 * existing account can log in instead and get its family back.
 */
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
        {syncEnabled && (
          <Button asChild variant="ghost" icon={LogIn}>
            <Link to="/account" search={{ mode: "login" }}>
              {t("account.haveAccount")}
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
