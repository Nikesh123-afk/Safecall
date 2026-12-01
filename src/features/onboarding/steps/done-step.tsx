import { Link } from "@tanstack/react-router";
import { Home, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Confetti } from "@/components/ui/confetti";
import { useStore } from "@/features/family/store";
import { InviteCard } from "@/features/family/components/invite-card";
import type { Onboarding } from "../use-onboarding";
import { RuleCard, StepTitle } from "../components/step-parts";

/**
 * Step 5: all set. Repeats the one safety rule, and whoever created the family gets an
 * invite for the next family member right away.
 */
export function DoneStep({ w }: { w: Onboarding }) {
  const { t } = useStore();
  return (
    <div className="space-y-6 text-center">
      <Confetti />
      <span className="mx-auto flex size-20 items-center justify-center rounded-chip bg-safe-tint">
        <ShieldCheck className="size-10 text-safe" aria-hidden="true" />
      </span>
      <StepTitle>{t("onboarding.s5title")}</StepTitle>
      {w.joined?.data?.vault.length ? (
        <p>{t("onboarding.familyQuestions")}</p>
      ) : (
        <p>{t("onboarding.s5text")}</p>
      )}
      <RuleCard />
      {w.mode === "create" && <InviteCard />}
      <Button asChild variant="trust" icon={Home}>
        <Link to="/home">{t("common.goHome")}</Link>
      </Button>
    </div>
  );
}
