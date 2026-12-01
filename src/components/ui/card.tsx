import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Plain white card: 16px radius, hairline border, the one shadow. */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn("rounded-card border border-line bg-surface p-4 shadow-card", className)}
    >
      {children}
    </section>
  );
}
