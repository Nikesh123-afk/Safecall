import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Phone, ShieldAlert, ShieldCheck, Siren } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { useToast } from "@/components/ui/toast";
import { InstallBanner } from "@/components/layout/install-banner";
import { useStore } from "@/features/family/store";
import type { PanicFlow } from "../use-panic-flow";
import { CautionPanel, StepNumber } from "../components/step-parts";
import { buzz } from "../haptics";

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
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 bg-danger-tint lg:mx-auto lg:max-w-phone"
      />
      <div className="animate-eg-slide-in flex flex-1 flex-col gap-3 pb-2 short:gap-2">
        {/* The verdict, centred: red shield, heading, and why (when they asked for the word). */}
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex size-16 items-center justify-center rounded-chip bg-danger text-on-color short:size-12">
            <ShieldAlert className="size-9 short:size-7" aria-hidden="true" />
          </span>
          <h1
            id="panic-title"
            tabIndex={-1}
            className="text-h1 font-bold text-danger outline-hidden"
          >
            {t("panic.scam")}
          </h1>
          {flow.askedMe && <p className="font-semibold text-ink">{t("panic.askedMeWhy")}</p>}
        </div>

        {/* Reassurance: the real person's last check-in (or a reminder to call them). */}
        <div className="flex items-center gap-3 rounded-panel border border-line bg-surface p-4 shadow-card short:py-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-chip bg-safe-tint text-safe">
            {latest && latest.lastCheckIn !== null ? (
              <ShieldCheck aria-hidden="true" />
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
                  {latest.place ? ` · ${latest.place}` : ""}
                </p>
                <p className="text-small text-ink-secondary">{t("panic.safeNote")}</p>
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

        <h2 id="do-title" className="mt-auto pt-1 font-bold">
          {t("panic.doInOrder")}
        </h2>
        <ol className="grid gap-3 short:gap-2" aria-labelledby="do-title">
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

        <CautionPanel>{t("panic.never")}</CautionPanel>
        <InstallBanner />
      </div>
    </>
  );
}
