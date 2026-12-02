import { useStore } from "@/features/family/store";
import { cn } from "@/lib/utils";

/** "Step 2 of 5" in words, centred above a slim segmented bar. */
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
      <p className="text-center text-small font-semibold text-ink-secondary" aria-hidden="true">
        {t("common.stepOf", { n: step, total })}
      </p>
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${total}, 1fr)` }}
        aria-hidden="true"
      >
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={cn("h-1.5 rounded-chip", i < step ? "bg-trust" : "bg-line")} />
        ))}
      </div>
    </div>
  );
}
