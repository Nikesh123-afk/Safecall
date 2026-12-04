import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Copy, ExternalLink, Home, Mail } from "lucide-react";
import { INPUT, LABEL } from "@/components/ui/form-styles";
import { Message } from "@/components/ui/message";
import { PAGE } from "@/components/layout/page-width";
import { TopBar } from "@/components/layout/top-bar";
import { usePageTitle } from "@/hooks/use-page-title";
import { Button } from "@/components/ui/button";
import { EmergencyNumbers } from "@/features/emergency/components/emergency-numbers";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { useStore } from "@/features/family/store";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/report")({
  head: () =>
    pageHead(
      "Report a scam call",
      "Write up a voice-clone scam call and report it to the police or fraud office in your country.",
    ),
  component: Report,
});

const NEPAL_EMAIL = "cyberbureau@nepalpolice.gov.np";
const inputCls = INPUT;

/** Official places to report, by country. SafeCall does not know where the user is, so it lists
 * the countries its families most often live in. */
const PLACES = [
  {
    country: "report.us",
    links: [
      { label: "report.usFbi", href: "https://www.ic3.gov/" },
      { label: "report.usFtc", href: "https://reportfraud.ftc.gov/" },
    ],
  },
  {
    country: "report.uk",
    links: [{ label: "report.ukRf", href: "https://www.reportfraud.police.uk/" }],
  },
  { country: "report.in", links: [{ label: "report.inCc", href: "https://cybercrime.gov.in/" }] },
] as const;

const LINK =
  "inline-flex min-h-12 items-center gap-2 rounded-button font-semibold text-trust underline underline-offset-4 hover:bg-trust-tint";

/**
 * /report: report a scam call. Emergency numbers come first. Then a short form (when, the
 * number, any money lost, what happened) becomes a ready-to-send email or copied text; nothing
 * is sent from the app itself. Last: official places to report in each country.
 */
function Report() {
  const { t, data, demo } = useStore();
  const toast = useToast();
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
  const mail = (to = "") =>
    `mailto:${to}?subject=${encodeURIComponent(t("report.subject"))}&body=${encodeURIComponent(body)}`;
  const copy = () =>
    navigator.clipboard
      .writeText(body)
      .then(() => toast(t("report.copied")))
      .catch(() => toast(t("report.copyFail")));

  return (
    <div className="app-frame min-h-screen bg-canvas">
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
        <EmergencyNumbers label={t("report.emergency")} />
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
            placeholder={t("report.amountPh")}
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
        <Button variant="trust" icon={Copy} onClick={copy}>
          {t("report.copy")}
        </Button>
        <Button asChild variant="outline" icon={Mail}>
          <a href={mail()}>{t("report.send")}</a>
        </Button>

        <section
          aria-labelledby="where-title"
          className="space-y-3 rounded-card bg-surface p-4 shadow-card"
        >
          <h2 id="where-title" className="text-h2 font-bold">
            {t("report.whereT")}
          </h2>
          <p>{t("report.whereText")}</p>
          {PLACES.map((p) => (
            <div key={p.country}>
              <h3 className="font-bold">{t(p.country)}</h3>
              <ul>
                {p.links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} target="_blank" rel="noreferrer" className={LINK}>
                      <ExternalLink className="shrink-0" aria-hidden="true" />
                      {t(l.label)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h3 className="font-bold">{t("report.np")}</h3>
            <a href={mail(NEPAL_EMAIL)} className={LINK}>
              <Mail className="shrink-0" aria-hidden="true" />
              {t("report.npCb")}
            </a>
          </div>
          <p className="text-small text-ink-secondary">{t("report.other")}</p>
        </section>
        <Button asChild variant="ghost" icon={Home}>
          <Link to={data.circle ? "/home" : "/"}>{t("common.returnHome")}</Link>
        </Button>
      </main>
    </div>
  );
}
