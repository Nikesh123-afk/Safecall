import type { ReactNode } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

const MESSAGE = {
  danger: { Icon: AlertCircle, tone: "text-danger" },
  safe: { Icon: CheckCircle2, tone: "text-safe" },
  caution: { Icon: AlertTriangle, tone: "text-caution" },
} as const;

/**
 * Short inline message (form error, saved, warning): always icon + words, never colour alone.
 * Renders nothing when empty, but keeps `role` so screen readers announce it when it fills in.
 */
export function Message({
  tone,
  role = tone === "danger" ? "alert" : "status",
  id,
  className,
  children,
}: {
  tone: keyof typeof MESSAGE;
  role?: "alert" | "status";
  id?: string;
  className?: string;
  children?: ReactNode;
}) {
  const { Icon, tone: color } = MESSAGE[tone];
  return (
    <p id={id} role={role} className={cn("flex items-start gap-2 font-semibold", color, className)}>
      {children ? (
        <>
          <Icon className="size-6 shrink-0" aria-hidden="true" />
          <span>{children}</span>
        </>
      ) : null}
    </p>
  );
}
