import { Lock, PhoneIncoming, ShieldAlert, ShieldCheck } from "lucide-react";
import { WIDE } from "@/components/layout/page-width";
import { useStore } from "@/features/family/store";
import { cn } from "@/lib/utils";

/*
 * "How it works" glimpses: small versions of SafeCall's real screens, built from the same tokens,
 * so the steps show the product instead of describing it. Decorative (the step text says it all).
 * Every glimpse has the same shape: a screen on top (it stretches, so the three line up) and one
 * result row at the bottom.
 */

/** A small dark call screen, matching the phone at the top of the page. */
function MiniCall({ line }: { line: string }) {
  const { t } = useStore();
  return (
    <div className="call-screen flex flex-col justify-center gap-3 rounded-card p-4 text-phone text-on-color antialiased">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-chip bg-on-color/20 text-small font-semibold">
          R
        </span>
        <div className="min-w-0">
          <p className="text-on-color/70">{t("landing.callIncoming")}</p>
          <p className="text-small font-semibold">Jake · {t("roles.grandson")}</p>
        </div>
      </div>
      <p className="mr-4 rounded-card rounded-tl-none bg-danger px-3 py-2">{line}</p>
    </div>
  );
}

/** Step 1: the hidden family word card, and the family phones that share it. */
function GlimpseWord() {
  const { t } = useStore();
  return (
    <>
      <div className="flex flex-col justify-center rounded-card border-2 border-trust bg-trust-tint p-4">
        <p className="flex items-center gap-2 text-small font-semibold">
          <Lock className="size-4 shrink-0 text-trust" />
          {t("home.wordLabel")}
        </p>
        <p lang="en" className="mt-1 text-display font-bold tracking-safeword text-trust">
          • • • • •
        </p>
        <p className="text-small text-ink-secondary">{t("landing.gNew")}</p>
      </div>
      <div className="flex min-h-16 items-center gap-3 rounded-card bg-surface px-4 py-3">
        <div className="flex shrink-0 -space-x-2">
          {["L", "J", "E"].map((n, i) => (
            <span
              key={n}
              className={cn(
                "flex size-9 items-center justify-center rounded-chip border-2 border-surface text-small font-bold text-on-color",
                i === 0 ? "bg-trust" : i === 1 ? "bg-safe" : "bg-caution",
              )}
            >
              {n}
            </span>
          ))}
        </div>
        <p className="text-small font-semibold">{t("landing.gPhones")}</p>
      </div>
    </>
  );
}

/** Step 2: the call arrives, and the one big red button on Home. */
function GlimpseCall() {
  const { t } = useStore();
  return (
    <>
      <MiniCall line={t("landing.callLine1")} />
      <div className="flex min-h-16 items-center gap-3 rounded-card bg-danger px-4 py-3 text-on-color shadow-card">
        <PhoneIncoming className="shrink-0" />
        <span className="font-bold">{t("home.panicTitle")}</span>
      </div>
    </>
  );
}

/** Step 3: the caller dodges the question; the verdict and Jake's real last check-in. */
function GlimpseVerdict({ checkedIn }: { checkedIn: string }) {
  const { t } = useStore();
  return (
    <>
      <MiniCall line={t("landing.gForgot")} />
      <div className="min-h-16 space-y-1 rounded-card bg-surface px-4 py-3">
        <p className="flex items-center gap-2 font-bold text-danger">
          <ShieldAlert className="size-5 shrink-0" />
          {t("panic.scam")}
        </p>
        <p className="flex items-start gap-2 text-small font-semibold text-safe">
          <ShieldCheck className="mt-0.5 size-5 shrink-0" />
          <span className="text-ink">
            {t("panic.checkedIn", { name: "Jake", ago: checkedIn })} · London
          </span>
        </p>
      </div>
    </>
  );
}

/** "How it works": three numbered steps joined by a line, each with a glimpse of the real screen. */
export function HowItWorks() {
  const { t, ago, now } = useStore();
  const steps = [
    { tt: t("landing.how1t"), d: t("landing.how1"), glimpse: <GlimpseWord /> },
    { tt: t("landing.how2t"), d: t("landing.how2"), glimpse: <GlimpseCall /> },
    {
      tt: t("landing.how3t"),
      d: t("landing.how3"),
      glimpse: <GlimpseVerdict checkedIn={ago(now - 3600000)} />,
    },
  ];
  return (
    <section aria-labelledby="how" className="border-t border-line bg-surface py-12 lg:py-16">
      <div className={WIDE}>
        <h2 id="how" className="text-h1 font-bold">
          {t("landing.howTitle")}
        </h2>
        <p className="mt-2 text-small text-ink-secondary lg:hidden">{t("landing.howSwipe")}</p>
        {/* Phones: a swipe row (the next step peeks in), so the page stays short. Desktop: 3 columns. */}
        <ol
          tabIndex={0}
          aria-label={t("landing.howTitle")}
          className="-mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 lg:mx-0 lg:mt-8 lg:grid lg:snap-none lg:grid-cols-3 lg:gap-8 lg:overflow-visible lg:px-0 lg:pb-0"
        >
          {steps.map((s, i) => (
            <li key={s.tt} className="flex w-[85%] min-w-0 shrink-0 snap-center flex-col lg:w-auto">
              {/* Number centred over its panel; the line joins the steps on wide screens. */}
              <div className="flex items-center justify-center gap-3" aria-hidden="true">
                <span
                  className={cn(
                    "hidden h-0.5 flex-1 lg:block",
                    i > 0 ? "bg-line" : "bg-transparent",
                  )}
                />
                <span
                  className={cn(
                    "flex size-12 shrink-0 items-center justify-center rounded-chip text-h2 font-bold text-on-color",
                    i === 2 ? "bg-danger" : "bg-trust",
                  )}
                >
                  {i + 1}
                </span>
                <span
                  className={cn(
                    "hidden h-0.5 flex-1 lg:block",
                    i < 2 ? "bg-line" : "bg-transparent",
                  )}
                />
              </div>
              {/* Picture first, so all three line up whatever the text length. */}
              <div
                aria-hidden="true"
                className="mt-4 flex flex-col gap-3 rounded-card bg-canvas p-4 lg:h-80 [&>:first-child]:flex-1 lg:[&>:last-child]:h-28"
              >
                {s.glimpse}
              </div>
              <h3 className="mt-5 text-h2 font-bold">{s.tt}</h3>
              <p className="mt-2 text-ink-secondary">{s.d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
