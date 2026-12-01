import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Phone, ShieldAlert, ShieldCheck, Siren } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { useToast } from "@/components/ui/toast";
import { InstallBanner } from "@/components/layout/install-banner";
import { useStore } from "@/features/family/store";
import type { PanicFlow } from "../use-panic-flow";
import { StepNumber } from "../components/flow-parts";
import { buzz } from "../buzz";

const firstName = (name: string) => name.split(" ")[0] ?? name;

/**
 * Step 3: "Likely a scam". Says "likely", never "certainly": it only knows the caller failed
 * the check. Then what to do, in order:
 *   1 Hang up (then, for a synced or demo family, "Warn my family" takes its place)
 *   2 Call the real person on their saved number
 *   3 Report the scam
 * Reassurance comes from the family member's last check-in, which is not a live location.
 */
export function VerdictStep({ flow }: { flow: PanicFlow }) {
  const { t, data, ago, demo, synced, warnFamily } = useStore();
  const toast = useToast();
  const [hungUp, setHungUp] = useState(false);
  const [warned, setWarned] = useState(false);
  const [warning, setWarning] = useState(false);
  // The person to call back: whoever checked in most recently.
  const others = data.members.filter((m) => !m.isMe);
  const latest = [...others].sort((a, b) => (b.lastCheckIn ?? 0) - (a.lastCheckIn ?? 0))[0];
  const callee = latest ?? others[0];

  /** Alert every family phone that someone is being targeted right now. */
  const warn = async () => {
    setWarning(true);
    try {
      const r = await warnFamily();
      setWarned(true);
      toast(t(r === "demo" ? "panic.warnedDemo" : "panic.warned"));
    } catch {
      toast(t("panic.warnFail"));
    } finally {
      setWarning(false);
    }
  };

  return (
    <>
      {/* Danger tint behind the whole verdict screen. */}
      <div aria-hidden="true" className="fixed inset-0 -z-10 bg-danger-tint" />
      <div className="animate-eg-slide-in flex flex-1 flex-col gap-2 pb-2">
        <div className="flex items-center gap-3">
          <ShieldAlert className="size-10 shrink-0 text-danger" aria-hidden="true" />
          <h1
            id="panic-title"
            tabIndex={-1}
            className="text-h1 font-bold text-danger outline-hidden"
          >
            {t("panic.scam")}
          </h1>
        </div>
        {flow.askedMe && <p className="font-semibold text-ink">{t("panic.askedMeWhy")}</p>}

        <div className="rounded-card border-2 border-safe bg-safe-tint p-3">
          {latest && latest.lastCheckIn !== null ? (
            <>
              <p className="flex items-start gap-2 font-semibold">
                <ShieldCheck className="shrink-0 text-safe" aria-hidden="true" />
                <span>
                  {t("panic.checkedIn", {
                    name: firstName(latest.name),
                    ago: ago(latest.lastCheckIn),
                  })}
                  {latest.place ? ` · ${latest.place}` : ""}
                </span>
              </p>
              <p className="text-small text-ink">{t("panic.safeNote")}</p>
            </>
          ) : (
            <p className="flex items-start gap-2 font-semibold">
              <Phone className="shrink-0 text-safe" aria-hidden="true" />
              <span>
                {callee
                  ? t("panic.confirmCall", { name: firstName(callee.name) })
                  : t("panic.noCheckin")}
              </span>
            </p>
          )}
        </div>

        <ol className="mt-auto grid gap-3" aria-label={t("panic.doInOrder")}>
          <li>
            {/* After hanging up, the same place offers "Warn my family" (synced or demo). */}
            {hungUp && (synced || demo) && !warned ? (
              <Button
                variant="danger"
                icon={Siren}
                className="min-h-16"
                loading={warning}
                onClick={() => {
                  buzz();
                  void warn();
                }}
              >
                {t("panic.warn")}
              </Button>
            ) : hungUp ? (
              <Message
                tone="safe"
                className="min-h-16 items-center rounded-button border-2 border-safe bg-surface px-3"
              >
                {t(warned ? "panic.warned" : "panic.hangupDone")}
              </Message>
            ) : (
              <Button
                variant="danger"
                icon={StepNumber(1)}
                className="min-h-16"
                onClick={() => {
                  buzz();
                  setHungUp(true);
                  if (synced || demo) toast(t("panic.hangupDone"));
                }}
              >
                {t("panic.hangup")}
              </Button>
            )}
          </li>
          {callee?.phone ? (
            <li>
              <Button
                asChild
                variant="trust"
                icon={StepNumber(2)}
                className="min-h-16"
                onClick={buzz}
              >
                <a href={`tel:${callee.phone}`}>
                  {t("panic.callReal", { name: firstName(callee.name) })}
                </a>
              </Button>
            </li>
          ) : (
            callee && (
              <li className="flex min-h-16 items-center gap-3 rounded-button border-2 border-line bg-surface px-3 text-small">
                {t("panic.noNumber", { name: callee.name })}
              </li>
            )
          )}
          <li>
            <Button
              asChild
              variant="outline"
              icon={StepNumber(callee?.phone ? 3 : 2, true)}
              className="min-h-16"
              onClick={buzz}
            >
              <Link to="/report">{t("panic.report")}</Link>
            </Button>
          </li>
        </ol>

        <Message tone="caution" role="status" className="text-small text-ink">
          {t("panic.never")}
        </Message>
        <InstallBanner />
      </div>
    </>
  );
}
