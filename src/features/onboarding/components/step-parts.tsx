import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/features/family/store";

/** The step's only h1. It takes focus when the step opens (see useOnboarding). */
export function StepTitle({ children }: { children: ReactNode }) {
  return (
    <h1 id="step-title" tabIndex={-1} className="text-h1 font-bold outline-hidden">
      {children}
    </h1>
  );
}

/**
 * A step's form. Browser validation is off: the wizard shows its own errors under each field,
 * in the user's language.
 */
export function StepForm({ onSubmit, children }: { onSubmit: () => void; children: ReactNode }) {
  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      noValidate
    >
      {children}
    </form>
  );
}

/** Continue (submits the form) above Back. Both are disabled while saving. */
export function NavButtons({
  onBack,
  label,
  icon = ArrowRight,
  loading = false,
}: {
  onBack: () => void;
  label: string;
  icon?: typeof ArrowRight;
  loading?: boolean;
}) {
  const { t } = useStore();
  return (
    <div className="grid gap-3 pt-2">
      <Button type="submit" variant="trust" icon={icon} loading={loading}>
        {label}
      </Button>
      <Button variant="ghost" icon={ArrowLeft} onClick={onBack} disabled={loading}>
        {t("common.back")}
      </Button>
    </div>
  );
}

/** The one safety rule: only the person receiving the call asks for the word. */
export function RuleCard() {
  const { t } = useStore();
  return (
    <div className="space-y-1 rounded-card border-2 border-caution bg-caution-tint p-4 text-left">
      <p className="flex items-center gap-2 font-bold">
        <Lightbulb className="shrink-0 text-caution" aria-hidden="true" />
        {t("onboarding.ruleTitle")}
      </p>
      <p>{t("onboarding.ruleText")}</p>
    </div>
  );
}
