import { createFileRoute, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { TopBar, btnClass, Card } from "@/components/eg/Shell";
import { SiteFooter } from "./index";
import { useStore } from "@/lib/store";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () =>
    pageHead(
      "About, privacy and limits",
      "Why safewords beat voice checks, SafeCall's privacy promise, threat model, limitations and credits.",
    ),
  component: About,
});

function Sec({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <Card>
      <h2 id={id} className="text-[1.5rem] font-extrabold">
        {title}
      </h2>
      <div className="mt-3 space-y-3">{children}</div>
    </Card>
  );
}

function About() {
  const { t, eraseAll, ready, data } = useStore();
  const navigate = useNavigate();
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
  ];
  return (
    <div className="min-h-screen">
      <TopBar />
      <main id="main" className="mx-auto max-w-xl space-y-4 px-4 py-6">
        <h1 className="text-[2rem] font-black">{t("about.title")}</h1>
        <Sec title={t("about.crisisT")}>
          <p>{t("about.crisis")}</p>
          <ul className="space-y-2">
            {sources.map((s) => (
              <li key={s.h}>
                <a
                  href={s.h}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-secondary underline underline-offset-4"
                >
                  ↗ {s.l}
                </a>
              </li>
            ))}
          </ul>
          <p className="text-base text-muted-foreground">{t("about.statsNote")}</p>
        </Sec>
        <Sec title={t("about.whyT")}>
          <p>{t("about.why")}</p>
        </Sec>
        <Sec id="privacy" title={t("about.privacyT")}>
          <ul className="space-y-2">
            <li>🔐 {t("about.p1")}</li>
            <li>🎙️ {t("about.p2")}</li>
            <li>🚫 {t("about.p3")}</li>
          </ul>
        </Sec>
        <Sec title={t("about.threatT")}>
          <ul className="space-y-2">
            {["t1", "t2"].map((k) => (
              <li key={k} className="font-semibold text-success">
                ✅ {t(`about.${k}`)}
              </li>
            ))}
            {["t3", "t4", "t5"].map((k) => (
              <li key={k} className="font-semibold text-primary">
                ❌ {t(`about.${k}`)}
              </li>
            ))}
          </ul>
        </Sec>
        <Sec title={t("about.limitsT")}>
          <ul className="list-disc space-y-2 pl-6">
            {["l1", "l2", "l3", "l4", "l5", "l6"].map((k) => (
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
        </Sec>
        {ready && data.circle && (
          <button
            type="button"
            className={btnClass("muted")}
            onClick={async () => {
              if (!window.confirm(t("about.resetConfirm"))) return;
              await eraseAll();
              navigate({ to: "/" });
            }}
          >
            🗑️ {t("about.reset")}
          </button>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
