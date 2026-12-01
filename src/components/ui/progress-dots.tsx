import { useStore } from "@/features/family/store";
import { cn } from "@/lib/utils";

/** Segmented progress bar plus "Step 2 of 5" in words. */
export function ProgressDots({ step, total }: { step: number; total: number }) {
  const { t } = useStore();
  return (
    <div
      className="space-y-2"
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={step}
      aria-label={t("common.stepOf", { n: step, total })}
    >
      <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn("h-2 flex-1 rounded-chip", i < step ? "bg-trust" : "bg-line")}
          />
        ))}
      </div>
      <p className="text-small font-semibold text-ink-secondary" aria-hidden="true">
        {t("common.stepOf", { n: step, total })}
      </p>
    </div>
  );
}
