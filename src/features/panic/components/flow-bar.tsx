import { useNavigate } from "@tanstack/react-router";
import { FlaskConical, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useStore } from "@/features/family/store";
import { cn } from "@/lib/utils";

/**
 * Top bar of the safety check: Exit (asks first, so a shaky thumb can't end the check by
 * mistake), the demo chip in demo mode, and "1 / 3" with 3 segments.
 */
export function FlowBar({ step }: { step: number }) {
  const { t, demo } = useStore();
  // Steps 1-2 sit on the calm blue screen; the verdict (3) on the light red one.
  const dark = step < 3;
  const navigate = useNavigate();
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="ghost"
            icon={X}
            className={cn("w-auto px-3 no-underline", dark && "text-on-color hover:bg-trust-hover")}
          >
            {t("panic.exit")}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("panic.leaveTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("panic.leaveText")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="trust">{t("panic.stay")}</AlertDialogCancel>
            <AlertDialogAction variant="outline" onClick={() => navigate({ to: "/home" })}>
              {t("panic.leave")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {demo && (
        <span className="flex items-center gap-1 rounded-chip border-2 border-caution bg-caution-tint px-3 text-small font-semibold text-ink">
          <FlaskConical className="size-4 shrink-0 text-caution" aria-hidden="true" />
          {t("demoBanner.chip")}
        </span>
      )}
      <div
        className="flex items-center gap-2"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={3}
        aria-valuenow={step}
        aria-label={t("common.stepOf", { n: step, total: 3 })}
      >
        <div className="flex gap-1" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={cn(
                "h-2 w-5 rounded-chip",
                n <= step
                  ? dark
                    ? "bg-on-color"
                    : "bg-trust"
                  : dark
                    ? "bg-trust-hover"
                    : "bg-line",
              )}
            />
          ))}
        </div>
        <span
          className={cn(
            "text-small font-semibold",
            dark ? "text-trust-tint" : "text-ink-secondary",
          )}
          aria-hidden="true"
        >
          {step} / 3
        </span>
      </div>
    </div>
  );
}
