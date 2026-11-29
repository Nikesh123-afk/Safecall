import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import { ClipboardCheck, ExternalLink, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { GITHUB_URL } from "@/lib/links";
import { btnClass } from "./Shell";

/**
 * Floating "For judges" button, bottom-right, desktop only (lg and up). Phones never see it, so
 * the real app stays clean for Sita. Opens a short guide to test SafeCall in under a minute.
 */
export function JudgesPanel() {
  const { t, tl } = useStore();
  const steps = tl("judges.steps");
  const linkCls = "font-bold text-secondary underline underline-offset-4";
  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger asChild>
        <button
          type="button"
          className="fixed right-6 bottom-24 z-30 hidden min-h-14 items-center gap-2 rounded-3xl bg-foreground px-5 text-lg font-bold text-background shadow-soft hover:-translate-y-0.5 lg:inline-flex"
        >
          <ClipboardCheck className="h-6 w-6" aria-hidden="true" />
          {t("judges.button")}
        </button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-card p-6 text-foreground shadow-soft data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogPrimitive.Title className="text-[1.75rem] font-black leading-tight">
                {t("judges.title")}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-1 text-muted-foreground">
                {t("judges.intro")}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-muted"
              aria-label={t("judges.close")}
            >
              <X className="h-6 w-6" aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>

          <dl className="mt-5 space-y-5">
            <div>
              <dt className="text-lg font-extrabold">⚡ {t("judges.quickT")}</dt>
              <dd className="mt-1 space-y-3">
                <p>{t("judges.quick")}</p>
                <DialogPrimitive.Close asChild>
                  <Link to="/demo" className={btnClass("primary")}>
                    ▶️ {t("judges.openDemo")}
                  </Link>
                </DialogPrimitive.Close>
              </dd>
            </div>

            <div>
              <dt className="text-lg font-extrabold">🧪 {t("judges.scenarioT")}</dt>
              <dd className="mt-1">
                <ol className="list-decimal space-y-1 pl-6">
                  {steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </dd>
            </div>

            <div>
              <dt className="text-lg font-extrabold">🛡️ {t("judges.threatT")}</dt>
              <dd className="mt-1">
                {t("judges.threat")}{" "}
                <DialogPrimitive.Close asChild>
                  <Link to="/about" className={linkCls}>
                    /about
                  </Link>
                </DialogPrimitive.Close>
              </dd>
            </div>

            <div>
              <dt className="text-lg font-extrabold">💻 {t("judges.sourceT")}</dt>
              <dd className="mt-1">
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className={`${linkCls} inline-flex items-center gap-1`}
                >
                  {t("judges.source")} <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </dd>
            </div>

            <div>
              <dt className="text-lg font-extrabold">📈 {t("judges.statsT")}</dt>
              <dd className="mt-1 rounded-2xl bg-primary-soft p-4">
                <p>
                  <span className="text-[2rem] font-black text-primary">$16B</span>{" "}
                  <span className="font-semibold">{t("judges.stat")}</span>
                </p>
                <p className="mt-1 text-base text-muted-foreground">{t("judges.statNote")}</p>
              </dd>
            </div>
          </dl>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
