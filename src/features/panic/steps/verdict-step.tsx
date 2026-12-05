import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, Check, Flag, Phone, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { useToast } from "@/components/ui/toast";
import { useStore } from "@/features/family/store";
import type { PanicFlow } from "../use-panic-flow";
import { CautionPanel, StepNumber } from "../components/step-parts";
import { buzz } from "../haptics";

const firstName = (name: string) => name.split(" ")[0] ?? name;

/** The two small white buttons side by side at the end of "Do this now" (design). */
const SMALL =
  "min-h-14 border border-line bg-surface text-body font-semibold text-ink hover:bg-canvas";

/**
 * Step 3: "This is likely a scam", as in the design. Says "likely", never "certainly": it only
 * knows the caller failed the check. The family member's last check-in reassures (it is not a
 * live location). Then "Do this now":
 *   1 Hang up the call
 *   2 Call the real person on their saved number
 *   then Warn family (synced or sample family) and Report, side by side.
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
  const canWarn = synced || demo;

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
      <div className="animate-eg-slide-in flex flex-1 flex-col gap-4 pb-2 short:gap-2">
        {/* The verdict, centred: red shield, heading, and why. */}
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex size-[4.75rem] items-center justify-center rounded-chip bg-danger text-on-color short:size-12">
            <ShieldAlert className="size-10 short:size-7" aria-hidden="true" />
          </span>
          <h1
            id="panic-title"
            tabIndex={-1}
            className="text-h1 font-bold text-danger outline-hidden"
          >
            {t("panic.scam")}
          </h1>
          <p className="text-ink">
            {flow.askedMe
              ? t("panic.askedMeWhy")
              : flow.wordOk
                ? t("panic.scamSub")
                : t("panic.scamWhy")}
          </p>
        </div>

        {/* Reassurance: the real person's last check-in (or a reminder to call them). */}
        <div className="flex items-center gap-3 rounded-panel border border-safe/20 bg-surface p-4 short:py-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-chip bg-safe-tint text-safe">
            {latest && latest.lastCheckIn !== null ? (
              <Check aria-hidden="true" />
            ) : (
              <Phone aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            {latest && latest.lastCheckIn !== null ? (
              <>
                <p className="font-bold text-safe">
                  {t("panic.checkedIn", {
                    name: firstName(latest.name),
                    ago: ago(latest.lastCheckIn),
                  })}
                </p>
                <p className="text-small text-ink-secondary">
                  {latest.place
                    ? t("panic.checkedFrom", { place: latest.place })
                    : t("panic.safeNote")}
                </p>
              </>
            ) : (
              <p className="font-semibold">
                {callee
                  ? t("panic.confirmCall", { name: firstName(callee.name) })
                  : t("panic.noCheckin")}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-3 short:space-y-2">
          <h2 id="do-title" className="font-bold">
            {t("panic.doInOrder")}
          </h2>
          <ol className="grid gap-3 short:gap-2" aria-labelledby="do-title">
            <li>
              {hungUp ? (
                <Message
                  tone="safe"
                  className="min-h-16 items-center rounded-button border-2 border-safe bg-surface px-3"
                >
                  {t("panic.hangupDone")}
                </Message>
              ) : (
                <Button
                  variant="danger"
                  icon={StepNumber(1)}
                  className="min-h-16 justify-start px-4"
                  onClick={() => {
                    buzz();
                    setHungUp(true);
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
                  className="min-h-16 justify-start px-4"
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
          </ol>
          <div className={canWarn ? "grid grid-cols-2 gap-3" : "grid"}>
            {canWarn && (
              <Button
                variant="ghost"
                icon={warned ? Check : Bell}
                className={SMALL}
                loading={warning}
                disabled={warned}
                onClick={() => {
                  buzz();
                  void warn();
                }}
              >
                {t("panic.warn")}
              </Button>
            )}
            <Button asChild variant="ghost" icon={Flag} className={SMALL} onClick={buzz}>
              <Link to="/report">{t("panic.report")}</Link>
            </Button>
          </div>
        </div>

        <div className="mt-auto">
          <CautionPanel>{t("panic.never")}</CautionPanel>
        </div>
      </div>
    </>
  );
}
