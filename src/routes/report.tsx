import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { TopBar, btnClass } from "@/components/eg/Shell";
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
const inputCls = "min-h-14 w-full rounded-2xl border-2 border-input bg-card px-4 py-3 text-lg";

function Report() {
  const { t, data } = useStore();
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
    <div className="min-h-screen">
      <TopBar />
      <main id="main" className="mx-auto max-w-xl space-y-4 px-4 py-6">
        <h1 className="text-[2rem] font-black">{t("report.title")}</h1>
        <p>{t("report.text")}</p>
        <a
          href="tel:100"
          className="block rounded-2xl bg-primary-soft p-4 text-center text-lg font-bold text-primary underline underline-offset-4"
        >
          📞 {t("report.emergency")}
        </a>
        <label className="block space-y-1">
          <span className="font-bold">{t("report.when")}</span>
          <input
            className={inputCls}
            type="datetime-local"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
          />
        </label>
        <label className="block space-y-1">
          <span className="font-bold">{t("report.number")}</span>
          <input
            className={inputCls}
            type="tel"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            maxLength={20}
          />
        </label>
        <label className="block space-y-1">
          <span className="font-bold">{t("report.amount")}</span>
          <input
            className={inputCls}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Rs 2,00,000"
            maxLength={30}
          />
        </label>
        <label className="block space-y-1">
          <span className="font-bold">{t("report.details")}</span>
          <textarea
            className={`${inputCls} min-h-32`}
            value={details}
            placeholder={t("report.detailsPh")}
            onChange={(e) => setDetails(e.target.value)}
            maxLength={1000}
          />
        </label>
        <a href={href} className={btnClass("primary", "min-h-16")}>
          ✉️ {t("report.send")}
        </a>
        <p className="text-center text-base text-muted-foreground">{CYBER_EMAIL}</p>
        <Link to={data.circle ? "/home" : "/"} className={btnClass("muted")}>
          {t("common.returnHome")}
        </Link>
      </main>
    </div>
  );
}
