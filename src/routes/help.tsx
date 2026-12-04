import { createFileRoute, Link } from "@tanstack/react-router";
import { useId, useMemo, useState } from "react";
import { ChevronRight, LifeBuoy, PhoneIncoming, Search, Send } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { INPUT, LABEL } from "@/components/ui/form-styles";
import { Message } from "@/components/ui/message";
import { PAGE } from "@/components/layout/page-width";
import { PageHeader } from "@/components/ui/page-header";
import { TopBar } from "@/components/layout/top-bar";
import { usePageTitle } from "@/hooks/use-page-title";
import { Button } from "@/components/ui/button";
import { EmergencyNumbers } from "@/features/emergency/components/emergency-numbers";
import { useSafeword } from "@/features/security/use-safeword";
import { SiteFooter } from "@/components/layout/site-footer";
import { useStore } from "@/features/family/store";
import { GITHUB_URL } from "@/lib/links";
import { cn } from "@/lib/utils";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/help")({
  head: () =>
    pageHead(
      "Help",
      "Answers to common SafeCall questions: forgotten words, lost phones, privacy, and how to report a problem.",
    ),
  component: Help,
});

const GROUPS = ["g1", "g2", "g3", "g4", "g5"] as const;

/** Lower-case and strip spaces at the ends, so search ignores case. */
const norm = (s: string) => s.toLocaleLowerCase().trim();

/**
 * /help: a scary-call shortcut and emergency numbers first (nobody should be searching FAQs
 * during a scam), then searchable questions in 5 groups, then a feedback form that opens a
 * GitHub issue.
 */
function Help() {
  const { t, tl, data, ready } = useStore();
  usePageTitle(t("help.title"));
  const [query, setQuery] = useState("");
  const q = norm(query);

  const groups = useMemo(
    () =>
      GROUPS.map((g) => ({
        id: g,
        title: t(`help.${g}t`),
        items: tl(`help.${g}`).map((x) => {
          const [question = "", answer = ""] = x.split("|");
          return { question, answer };
        }),
      })),
    [t, tl],
  );
  // Every word typed must appear somewhere in the question or the answer.
  const words = q.split(/\s+/).filter(Boolean);
  const shown = groups
    .map((g) => ({
      ...g,
      items: g.items.filter((it) => {
        const text = norm(`${it.question} ${it.answer}`);
        return words.every((w) => text.includes(w));
      }),
    }))
    .filter((g) => g.items.length > 0);
  const count = shown.reduce((n, g) => n + g.items.length, 0);

  const content = (
    <>
      <PageHeader title={t("help.title")} desc={t("help.desc")} />

      {/* People may land here mid-call: the way out comes before any reading. */}
      <section
        aria-labelledby="urgent-title"
        className="space-y-3 rounded-card border-2 border-danger bg-danger-tint p-4"
      >
        <h2 id="urgent-title" className="flex items-center gap-2 font-bold">
          <PhoneIncoming className="shrink-0 text-danger" aria-hidden="true" />
          {t("help.urgentT")}
        </h2>
        <p>{t("help.urgentText")}</p>
        <div className="grid gap-3">
          <Button asChild variant="danger" icon={PhoneIncoming}>
            <Link to={data.circle ? "/panic" : "/demo"}>{t("help.urgentSteps")}</Link>
          </Button>
        </div>
        <EmergencyNumbers label={t("help.police")} />
      </section>

      <section aria-labelledby="faq-title" className="space-y-4">
        <label className="block space-y-1">
          <span className={LABEL}>{t("help.search")}</span>
          <span className="relative block">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-secondary"
              aria-hidden="true"
            />
            <input
              type="search"
              className={cn(INPUT, "pl-12")}
              value={query}
              placeholder={t("help.searchPh")}
              onChange={(e) => setQuery(e.target.value)}
            />
          </span>
        </label>
        <p className="text-small text-ink-secondary" role="status">
          {q &&
            (count === 1
              ? t("help.found1")
              : count
                ? t("help.found", { n: count })
                : t("help.none"))}
        </p>
        <h2 id="faq-title" className="sr-only">
          {t("help.title")}
        </h2>
        {shown.map((g) => (
          <div key={g.id} className="space-y-2">
            <h3 className="font-bold text-ink-secondary">{g.title}</h3>
            <div className="divide-y divide-line rounded-card border border-line bg-surface px-4 shadow-card">
              {g.items.map((it) => (
                // Open every match while searching, so the answer is visible without a tap.
                <details key={it.question + q} open={!!q} className="group py-1">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 rounded-button font-semibold [&::-webkit-details-marker]:hidden">
                    <ChevronRight
                      className="size-5 shrink-0 text-trust transition-transform group-open:rotate-90 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                    {it.question}
                  </summary>
                  <p className="pb-3 pl-7">{it.answer}</p>
                </details>
              ))}
            </div>
          </div>
        ))}
      </section>

      <Feedback />
    </>
  );

  // Family members keep the bottom tabs; visitors without a circle get the public page layout.
  if (ready && data.circle)
    return (
      <AppShell>
        <div className="space-y-8">{content}</div>
      </AppShell>
    );
  return (
    <div className="min-h-screen bg-canvas">
      <TopBar />
      <main id="main" className={cn(PAGE, "animate-eg-fade-in space-y-8 py-8")}>
        {content}
      </main>
      <SiteFooter />
    </div>
  );
}

const TYPES = ["fbProblem", "fbIdea", "fbQuestion"] as const;

/**
 * Feedback without a server: builds a GitHub issue and opens it. Nothing is sent until the person
 * presses Submit on GitHub. Blocks sending if the message holds the family word or a backup answer.
 */
function Feedback() {
  const { t, lang, data } = useStore();
  const { word } = useSafeword();
  const [type, setType] = useState<(typeof TYPES)[number]>("fbProblem");
  const [msg, setMsg] = useState("");
  const [device, setDevice] = useState(true);
  const name = useId();

  const secrets = [word, ...data.vault.map((v) => v.a)].map(norm).filter((s) => s.length >= 3);
  const text = norm(msg);
  const leaks = secrets.some((s) => text.includes(s));

  const href = () => {
    const kind = t(`help.${type}`);
    const details = device
      ? `\n\n---\nApp: SafeCall · Language: ${lang} · Screen: ${window.innerWidth}×${window.innerHeight} · Browser: ${navigator.userAgent}`
      : "";
    const title = `[${kind}] ${msg.trim().split("\n")[0]?.slice(0, 60) ?? ""}`;
    return `${GITHUB_URL}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(msg.trim() + details)}`;
  };

  return (
    <Card className="space-y-4">
      <h2 className="flex items-center gap-2 text-h2 font-bold">
        <LifeBuoy className="shrink-0 text-trust" aria-hidden="true" />
        {t("help.fbT")}
      </h2>
      <p>{t("help.fbText")}</p>
      <fieldset className="space-y-2">
        <legend className={LABEL}>{t("help.fbType")}</legend>
        <div className="flex flex-wrap gap-2">
          {TYPES.map((k) => (
            <label
              key={k}
              className={cn(
                "pressable flex min-h-12 cursor-pointer items-center justify-center rounded-button border-2 px-5 text-center font-semibold has-focus-visible:outline-3 has-focus-visible:outline-trust",
                type === k ? "border-trust bg-trust-tint text-trust" : "border-line bg-surface",
              )}
            >
              <input
                type="radio"
                name={name}
                className="sr-only"
                checked={type === k}
                onChange={() => setType(k)}
              />
              {t(`help.${k}`)}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block space-y-1">
        <span className={LABEL}>{t("help.fbMsg")}</span>
        <textarea
          className={cn(INPUT, "min-h-32 py-3")}
          value={msg}
          maxLength={2000}
          placeholder={t("help.fbPh")}
          autoComplete="off"
          onChange={(e) => setMsg(e.target.value)}
        />
      </label>
      <Message tone="caution">{t("help.fbNever")}</Message>
      {leaks && (
        <Message tone="danger" role="alert">
          {t("help.fbLeak")}
        </Message>
      )}
      <label className="flex min-h-12 cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          className="mt-1 size-6 shrink-0 accent-trust"
          checked={device}
          onChange={(e) => setDevice(e.target.checked)}
        />
        <span>{t("help.fbDevice")}</span>
      </label>
      <Button
        variant="trust"
        icon={Send}
        disabled={!msg.trim() || leaks}
        onClick={() => window.open(href(), "_blank", "noopener,noreferrer")}
      >
        {t("help.fbSend")}
      </Button>
    </Card>
  );
}
