import type { ComponentType, ReactNode } from "react";
import type { LucideProps } from "lucide-react";

/** Empty state: large friendly icon, one sentence, one action. */
export function EmptyState({
  Icon,
  title,
  text,
  action,
}: {
  Icon: ComponentType<LucideProps>;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-card border-2 border-dashed border-line bg-surface p-6 text-center">
      <span className="mx-auto flex size-16 items-center justify-center rounded-chip bg-trust-tint text-trust">
        <Icon className="size-8" aria-hidden="true" />
      </span>
      <p className="mt-3 text-h2 font-bold">{title}</p>
      <p className="mt-1 text-ink-secondary">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
