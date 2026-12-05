import { Check, Clock, HelpCircle } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { useStore } from "@/features/family/store";
import type { Member } from "@/features/family/types";
import { cn } from "@/lib/utils";

const ONE_DAY = 24 * 3600000;
/** Checked in within the last day, longer ago, or never. */
function statusOf(m: Member, now: number): "ok" | "old" | "none" {
  if (m.lastCheckIn === null) return "none";
  return now - m.lastCheckIn < ONE_DAY ? "ok" : "old";
}

/** Status chip, as in the design: "Safe · 1h ago" in green, "Not today" in amber. Icon + words. */
function StatusChip({ status, ago }: { status: "ok" | "old" | "none"; ago: string }) {
  const { t } = useStore();
  const c = {
    ok: { Icon: Check, cls: "bg-safe-tint text-safe", word: `${t("home.statusSafe")} · ${ago}` },
    old: { Icon: Clock, cls: "bg-caution-tint text-caution", word: t("home.chipStale") },
    none: { Icon: HelpCircle, cls: "bg-canvas text-ink-secondary", word: t("home.chipNone") },
  }[status];
  return (
    <span
      className={cn(
        "ml-auto inline-flex shrink-0 items-center gap-0.5 rounded-chip px-2 py-1 text-[0.875rem] leading-5 font-semibold whitespace-nowrap",
        c.cls,
      )}
    >
      <c.Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {c.word}
    </span>
  );
}

/**
 * Family member row, as in the design: avatar initial, name and "role · place", and the
 * check-in chip on the right. With `children` (the Family tab's Call / Mark safe / Remove),
 * tapping the row opens them underneath, so the list itself stays short.
 */
export function MemberRow({ m, children }: { m: Member; children?: ReactNode }) {
  const { t, ago, now } = useStore();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const st = statusOf(m, now);
  const head = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-chip font-bold",
          m.isMe ? "bg-line text-ink" : "bg-trust-tint text-trust",
        )}
      >
        {m.name.trim().charAt(0).toUpperCase()}
      </span>
      <span className="flex min-w-[7.5rem] flex-1 flex-col text-left">
        <span className="font-semibold">
          {m.name}{" "}
          {m.isMe && <span className="font-normal text-ink-secondary">({t("home.you")})</span>}
        </span>
        <span className="text-small text-ink-secondary">
          {t(`roles.${m.role}`)}
          {m.place ? ` · ${m.place}` : ""}
        </span>
      </span>
      <StatusChip status={st} ago={st === "none" ? "" : ago(m.lastCheckIn)} />
    </>
  );
  return (
    <li className="min-w-0 py-3">
      {children ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="flex w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-button text-ink"
        >
          {head}
        </button>
      ) : (
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">{head}</div>
      )}
      {children && open && <div id={panelId}>{children}</div>}
    </li>
  );
}
