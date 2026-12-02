import { Check, Clock, HelpCircle } from "lucide-react";
import type { ReactNode } from "react";
import { useStore } from "@/features/family/store";
import type { Member } from "@/features/family/types";
import { cn } from "@/lib/utils";

const ONE_DAY = 24 * 3600000;
/** Checked in within the last day, longer ago, or never. */
function statusOf(m: Member, now: number): "ok" | "old" | "none" {
  if (m.lastCheckIn === null) return "none";
  return now - m.lastCheckIn < ONE_DAY ? "ok" : "old";
}

/** Status chip: icon + words (status and how long ago), never colour alone. */
function StatusChip({ status, ago }: { status: "ok" | "old" | "none"; ago: string }) {
  const { t } = useStore();
  const c = {
    ok: { Icon: Check, cls: "bg-safe-tint text-safe", word: `${t("home.statusSafe")} · ${ago}` },
    // "2 days ago" in amber with a clock says "not today" without a second long phrase.
    old: { Icon: Clock, cls: "bg-caution-tint text-caution", word: ago },
    none: { Icon: HelpCircle, cls: "bg-canvas text-ink-secondary", word: t("home.chipNone") },
  }[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-chip px-3 py-0.5 text-small font-semibold",
        c.cls,
      )}
    >
      <c.Icon className="size-4 shrink-0" aria-hidden="true" />
      {c.word}
    </span>
  );
}

/** Family member row: avatar initial, then name, role · place, and the check-in chip. */
export function MemberRow({ m, children }: { m: Member; children?: ReactNode }) {
  const { t, ago, now } = useStore();
  const st = statusOf(m, now);
  return (
    <li className="min-w-0 py-3">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-chip bg-trust-tint font-bold text-trust"
        >
          {m.name.trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {m.name}{" "}
            {m.isMe && <span className="font-normal text-ink-secondary">({t("home.you")})</span>}
          </p>
          <p className="text-small text-ink-secondary">
            {t(`roles.${m.role}`)}
            {m.place ? ` · ${m.place}` : ""}
          </p>
          <div className="mt-1">
            <StatusChip status={st} ago={st === "none" ? "" : ago(m.lastCheckIn)} />
          </div>
        </div>
      </div>
      {children}
    </li>
  );
}
