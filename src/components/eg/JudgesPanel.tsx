import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import {
  ClipboardCheck,
  Code2,
  ExternalLink,
  FlaskConical,
  Play,
  ShieldCheck,
  TrendingUp,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useStore } from "@/lib/store";
import { GITHUB_URL } from "@/lib/links";
import { Button } from "./Button";

const LINK =
  "inline-flex min-h-14 items-center gap-2 rounded-button font-semibold text-trust underline underline-offset-4 hover:bg-trust-tint";

function Item({ Icon, title, children }: { Icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <div>
      <dt className="flex items-center gap-2 font-bold">
        <Icon className="shrink-0 text-trust" aria-hidden="true" />
        {title}
      </dt>
      <dd className="mt-1 space-y-3">{children}</dd>
    </div>
  );
}

/**
 * Floating "For judges" button, bottom-right, desktop only (lg and up). Phones never see it, so
 * the real app stays clean for Sita. Opens a short guide to test SafeCall in under a minute.
 */
export function JudgesPanel() {
  const { t, tl } = useStore();
  const steps = tl("judges.steps");
  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger asChild>
        <Button
          variant="trust"
          icon={ClipboardCheck}
          className="fixed right-6 bottom-24 z-30 hidden w-auto px-6 lg:inline-flex"
        >
          {t("judges.button")}
        </Button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="duration-fade fixed inset-0 z-50 bg-overlay data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="duration-fade max-h-dialog fixed inset-x-5 top-1/2 z-50 mx-auto max-w-content -translate-y-1/2 overflow-y-auto rounded-card border border-line bg-surface p-6 text-ink shadow-card data-[state=open]:animate-in data-[state=open]:fade-in-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogPrimitive.Title className="text-h1 font-bold">
                {t("judges.title")}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-1 text-ink-secondary">
                {t("judges.intro")}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              className="pressable inline-flex size-14 shrink-0 items-center justify-center rounded-chip bg-canvas text-ink hover:bg-trust-tint"
              aria-label={t("judges.close")}
            >
              <X aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>

          <dl className="mt-6 space-y-6">
            <Item Icon={Zap} title={t("judges.quickT")}>
              <p>{t("judges.quick")}</p>
              <DialogPrimitive.Close asChild>
                <Button asChild variant="trust" icon={Play}>
                  <Link to="/demo">{t("judges.openDemo")}</Link>
                </Button>
              </DialogPrimitive.Close>
            </Item>

            <Item Icon={FlaskConical} title={t("judges.scenarioT")}>
              <ol className="list-decimal space-y-1 pl-6">
                {steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </Item>

            <Item Icon={ShieldCheck} title={t("judges.threatT")}>
              <p>
                {t("judges.threat")}{" "}
                <DialogPrimitive.Close asChild>
                  <Link to="/about" className={LINK}>
                    /about
                  </Link>
                </DialogPrimitive.Close>
              </p>
            </Item>

            <Item Icon={Code2} title={t("judges.sourceT")}>
              <a href={GITHUB_URL} target="_blank" rel="noreferrer" className={LINK}>
                {t("judges.source")} <ExternalLink aria-hidden="true" />
              </a>
            </Item>

            <Item Icon={TrendingUp} title={t("judges.statsT")}>
              <div className="rounded-card bg-danger-tint p-4">
                <p>
                  <span className="text-display font-bold text-danger">$16B</span>{" "}
                  <span className="font-semibold">{t("judges.stat")}</span>
                </p>
                <p className="mt-1 text-small text-ink">{t("judges.statNote")}</p>
              </div>
            </Item>
          </dl>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
