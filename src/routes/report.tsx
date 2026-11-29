import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Home, Mail, Phone } from "lucide-react";
import { INPUT, LABEL, Message, PAGE, TopBar, usePageTitle } from "@/components/eg/Shell";
import { Button } from "@/components/eg/Button";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/report")({
  head: () =>
    pageHead(
      "Report a scam call",
      "Send a ready-made report of a voice-clone scam call to Nepal Police Cyber Bureau.",
    ),
  component: Report,
});

const CYBER_EMAIL = "cyberbureau@nepalpolice.gov.np";
const inputCls = INPUT;

function Report() {
  const { t, data, demo } = useStore();
  usePageTitle(t("report.title"));
  const [when, setWhen] = useState(() => "");
  const [number, setNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [details, setDetails] = useState("");
  const body = [
    `${t("report.when")} ${when || new Date().toLocaleString()}`,
    `${t("report.number")}: ${number}`,
    `${t("report.amount")}: ${amount}`,
    `${t("report.details")} ${details}`,
    "",
    t("report.bodyNote"),
    data.circle?.familyName ? `${t("report.family")}: ${data.circle.familyName}` : "",
  ].join("\n");
  const href = `mailto:${CYBER_EMAIL}?subject=${encodeURIComponent(t("report.subject"))}&body=${encodeURIComponent(body)}`;

  return (
    <div className="min-h-screen bg-canvas">
      <TopBar />
      <main id="main" className={cn(PAGE, "animate-eg-fade-in space-y-4 py-6")}>
        <h1 className="text-h1 font-bold">{t("report.title")}</h1>
        <p>{t("report.text")}</p>
        {/* Judges test with the demo family: make sure nobody reports a fake call to real police. */}
        {demo && (
          <div className="rounded-card border-2 border-caution bg-caution-tint p-4">
            <Message tone="caution" role="status" className="text-ink">
              {t("report.demoWarn")}
            </Message>
          </div>
        )}
        <Button asChild variant="primary" icon={Phone}>
          <a href="tel:100">{t("report.emergency")}</a>
        </Button>
        <label className="block space-y-1">
          <span className={LABEL}>{t("report.when")}</span>
          <input
            className={inputCls}
            type="datetime-local"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
          />
        </label>
        <label className="block space-y-1">
          <span className={LABEL}>{t("report.number")}</span>
          <input
            className={inputCls}
            type="tel"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            maxLength={20}
          />
        </label>
        <label className="block space-y-1">
          <span className={LABEL}>{t("report.amount")}</span>
          <input
            className={inputCls}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Rs 2,00,000"
            maxLength={30}
          />
        </label>
        <label className="block space-y-1">
          <span className={LABEL}>{t("report.details")}</span>
          <textarea
            className={`${inputCls} min-h-32`}
            value={details}
            placeholder={t("report.detailsPh")}
            onChange={(e) => setDetails(e.target.value)}
            maxLength={1000}
          />
        </label>
        <Button asChild variant="trust" icon={Mail}>
          <a href={href}>{t("report.send")}</a>
        </Button>
        <p className="text-center text-small text-ink-secondary">{CYBER_EMAIL}</p>
        <Button asChild variant="ghost" icon={Home}>
          <Link to={data.circle ? "/home" : "/"}>{t("common.returnHome")}</Link>
        </Button>
      </main>
    </div>
  );
}
