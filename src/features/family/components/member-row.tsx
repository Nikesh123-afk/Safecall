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

/** Status chip: icon + word, never colour alone. */
function StatusChip({ status }: { status: "ok" | "old" | "none" }) {
  const { t } = useStore();
  const c = {
    ok: { Icon: Check, cls: "border-safe bg-safe-tint text-safe", word: t("home.statusSafe") },
    old: {
      Icon: Clock,
      cls: "border-caution bg-caution-tint text-caution",
      word: t("home.chipStale"),
    },
    none: {
      Icon: HelpCircle,
      cls: "border-ink-secondary bg-canvas text-ink-secondary",
      word: t("home.chipNone"),
    },
  }[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-chip border-2 px-2 text-small font-semibold",
        c.cls,
      )}
    >
      <c.Icon className="size-4 shrink-0" aria-hidden="true" />
      {c.word}
    </span>
  );
}

/** Family member row: avatar initial, name + role, relative time, status chip. */
export function MemberRow({ m, children }: { m: Member; children?: ReactNode }) {
  const { t, ago, now } = useStore();
  const st = statusOf(m, now);
  return (
    <li className="min-w-0 py-4">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-chip bg-trust-tint text-h2 font-bold text-trust"
        >
          {m.name.trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {m.name}, {t(`roles.${m.role}`)}{" "}
            {m.isMe && <span className="font-normal text-ink-secondary">({t("home.you")})</span>}
          </p>
          <p className="text-small text-ink-secondary">
            {st !== "none" && ago(m.lastCheckIn)}
            {st !== "none" && m.place ? " · " : ""}
            {m.place}
          </p>
          <div className="mt-1">
            <StatusChip status={st} />
          </div>
        </div>
      </div>
      {children}
    </li>
  );
}
