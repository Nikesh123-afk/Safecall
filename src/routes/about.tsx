import { createFileRoute, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Github,
  Lock,
  MicOff,
  ShieldOff,
  Trash2,
  XCircle,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { AppShell } from "@/components/layout/app-shell";
import { usePageTitle } from "@/hooks/use-page-title";
import { Button } from "@/components/ui/button";
import { useStore } from "@/features/family/store";
import { GITHUB_URL } from "@/lib/links";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () =>
    pageHead(
      "About, privacy and limits",
      "Why safewords beat voice checks, SafeCall's privacy promise, threat model, limitations and credits.",
    ),
  component: About,
});

/** Long-form section: a rule, a serif heading, then text (an article, not a stack of cards). */
function Sec({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-6">
      <h2 id={id} className="text-h2 font-bold">
        {title}
      </h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

/**
 * /about: why SafeCall exists and how far it can be trusted. The threat model ("protects
 * against" / "does not protect against"), the privacy promise, the sources behind every
 * figure on the landing page, and "Erase everything" for this phone.
 */
function About() {
  const { t, eraseAll, ready, data, demo } = useStore();
  const navigate = useNavigate();
  usePageTitle(t("landing.about"));
  const sources = [
    {
      l: t("about.src1"),
      h: "https://www2.deloitte.com/us/en/insights/industry/financial-services/financial-services-industry-predictions/2024/deepfake-banking-fraud-risk-on-the-rise.html",
    },
    { l: t("about.src2"), h: "https://www.ic3.gov/PSA/2024/PSA241203" },
    {
      l: t("about.src3"),
      h: "https://www.mcafee.com/blogs/privacy-identity-protection/artificial-imposters-cybercriminals-turn-to-ai-voice-cloning-for-a-new-breed-of-scam/",
    },
    {
      l: t("about.src4"),
      h: "https://english.onlinekhabar.com/cyber-fraud-surges-targeting-nepalis.html",
    },
    {
      l: t("about.src5"),
      h: "https://www.lokmattimes.com/maharashtra/mumbai-businessman-loses-rs-80000-in-ai-voice-cloning-scam-a505",
    },
    {
      l: t("about.src6"),
      h: "https://www.malwarebytes.com/blog/news/2026/06/americans-lost-nearly-900-million-to-ai-powered-scams-fbi-says",
    },
  ];
  return (
    <AppShell back>
      <div className="space-y-8">
        <PageHeader title={t("about.title")} desc={t("about.desc")} />
        <Sec title={t("about.crisisT")}>
          <p>{t("about.crisis")}</p>
          <ul className="space-y-3">
            {sources.map((s) => (
              <li key={s.h}>
                <a
                  href={s.h}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-14 items-center gap-2 rounded-button font-semibold text-trust underline underline-offset-4 hover:bg-trust-tint"
                >
                  <ExternalLink className="shrink-0" aria-hidden="true" />
                  {s.l}
                </a>
              </li>
            ))}
          </ul>
          <p className="text-small text-ink-secondary">{t("about.statsNote")}</p>
        </Sec>
        <Sec title={t("about.whyT")}>
          <p>{t("about.why")}</p>
        </Sec>
        <Sec id="privacy" title={t("about.privacyT")}>
          <ul className="space-y-3">
            {[
              { Icon: Lock, k: "p1" },
              { Icon: MicOff, k: "p2" },
              { Icon: ShieldOff, k: "p3" },
            ].map(({ Icon, k }) => (
              <li key={k} className="flex gap-3">
                <Icon className="shrink-0 text-trust" aria-hidden="true" />
                <span>{t(`about.${k}`)}</span>
              </li>
            ))}
          </ul>
        </Sec>
        <Sec title={t("about.threatT")}>
          <h3 className="font-bold text-safe">{t("about.protects")}</h3>
          <ul className="space-y-3">
            {["t1", "t6", "t2"].map((k) => (
              <li key={k} className="flex gap-3 font-semibold">
                <CheckCircle2 className="shrink-0 text-safe" aria-hidden="true" />
                <span>{t(`about.${k}`)}</span>
              </li>
            ))}
          </ul>
          <h3 className="pt-2 font-bold text-danger">{t("about.notProtects")}</h3>
          <ul className="space-y-3">
            {["t3", "t4", "t5"].map((k) => (
              <li key={k} className="flex gap-3 font-semibold">
                <XCircle className="shrink-0 text-danger" aria-hidden="true" />
                <span>{t(`about.${k}`)}</span>
              </li>
            ))}
          </ul>
        </Sec>
        <Sec title={t("about.limitsT")}>
          <ul className="list-disc space-y-2 pl-6">
            {["l1", "l2", "l3", "l7", "l8", "l4", "l5", "l6"].map((k) => (
              <li key={k}>{t(`about.${k}`)}</li>
            ))}
          </ul>
        </Sec>
        <Sec title={t("about.creditsT")}>
          <ul className="list-disc space-y-2 pl-6">
            {["c1", "c2", "c3", "c4"].map((k) => (
              <li key={k}>{t(`about.${k}`)}</li>
            ))}
          </ul>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-14 items-center gap-2 rounded-button font-semibold text-trust underline underline-offset-4 hover:bg-trust-tint"
          >
            <Github className="shrink-0" aria-hidden="true" />
            {t("about.source")}
          </a>
        </Sec>
        {ready && data.circle && !demo && (
          <Button
            variant="ghost"
            icon={Trash2}
            className="text-danger"
            onClick={async () => {
              if (!window.confirm(t("about.resetConfirm"))) return;
              await eraseAll();
              navigate({ to: "/" });
            }}
          >
            {t("about.reset")}
          </Button>
        )}
      </div>
    </AppShell>
  );
}
