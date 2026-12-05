import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Gavel,
  MapPin,
  MessageCircle,
  Mic,
  Share2,
  ShieldCheck,
  TriangleAlert,
  Video,
  type LucideIcon,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { usePageTitle } from "@/hooks/use-page-title";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useStore } from "@/features/family/store";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/learn")({
  head: () =>
    pageHead(
      "Learn",
      "Real scam cases from the news: a cloned daughter's voice, a grandson 'in jail', fake police on a video call, a hacked WhatsApp. How to spot each one and what to do.",
    ),
  component: () => (
    <AppShell>
      <Learn />
    </AppShell>
  ),
});

/**
 * The lessons, in order. l1-l4 are real cases reported in the news (learn.lN in the locales):
 * where and when (`place`), what the scammer said (`say`: their reported words when `quote`,
 * otherwise what the call was), what happened, two signs (`list`), what to do, and the news
 * source (`src`, linked to `url`). l5 sums it all up in 3 rules. Only add a case with a public
 * news report to link to: the point is that these really happened.
 */
const LESSONS: {
  key: string;
  Icon: LucideIcon;
  tint: string;
  ink: string;
  /** The news report. Absent: the 3 rules. */
  url?: string;
  /** `say` is the scammer's own reported words, shown in quotation marks. */
  quote?: true;
}[] = [
  {
    key: "l1",
    Icon: Mic,
    tint: "bg-trust-tint",
    ink: "text-trust",
    quote: true,
    url: "https://globalnews.ca/news/9629883/ai-kidnapping-scam-teen-girl-voice-cloned-extortion-arizona-jennifer-destefano/",
  },
  {
    key: "l2",
    Icon: Gavel,
    tint: "bg-caution-tint",
    ink: "text-caution",
    url: "https://futurism.com/scammers-voice-cloning-grandma-jail",
  },
  {
    key: "l3",
    Icon: Video,
    tint: "bg-danger-tint",
    ink: "text-danger",
    url: "https://www.thequint.com/amp/story/news/webqoof/video-call-scam-money-lost-in-fraud-over-skype-digital-arrest",
  },
  {
    key: "l4",
    Icon: MessageCircle,
    tint: "bg-trust-tint",
    ink: "text-trust",
    quote: true,
    url: "https://english.onlinekhabar.com/cyber-fraud-surges-targeting-nepalis.html",
  },
  { key: "l5", Icon: ShieldCheck, tint: "bg-safe-tint", ink: "text-safe" },
];

const ARROW =
  "pressable flex size-12 shrink-0 items-center justify-center rounded-button border border-line bg-surface text-trust shadow-card hover:bg-trust-tint";

/**
 * /learn: five short lessons anyone can follow. Four are real scams from the news (a cloned
 * daughter's voice in the USA, a grandson "in jail" in Canada, fake police on a video call in
 * India, hacked WhatsApp accounts of Nepalis abroad): what the scammer said, what happened,
 * the signs, and the one thing to do, with a link to the news report. The fifth sums it up in
 * 3 rules. The lesson number and the arrows sit above the card so they are always on screen;
 * the card can also be swiped. Each lesson can be shared on WhatsApp, so the family learns it.
 */
function Learn() {
  const { t, tl } = useStore();
  const [i, setI] = useState(0);
  const [dx, setDx] = useState(0);
  const start = useRef<number | null>(null);
  usePageTitle(t("nav.learn"));

  const lesson = LESSONS[i] ?? LESSONS[0]!;
  const k = (part: string) => `learn.${lesson.key}.${part}`;
  const title = t(k("t"));
  const say = lesson.url ? t(k("say")) : "";
  const shown = lesson.quote ? `“${say}”` : say;
  const list = tl(k("list"));
  const todo = t(k("do"));
  const go = (n: number) => {
    setDx(0);
    setI((n + LESSONS.length) % LESSONS.length);
  };
  const shareText = [
    `${t("learn.shareIntro")} ${title}${lesson.url ? ` (${t(k("place"))})` : ""}`,
    shown,
    lesson.url && t(k("happened")),
    ...list.map((x) => `• ${x}`),
    `✅ ${todo}`,
    lesson.url,
    "— SafeCall",
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <div className="space-y-3">
      <h1 className="text-h1 font-bold">{t("learn.title")}</h1>

      {/* Lesson n of 5, with the arrows: always visible above the card. */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          className={ARROW}
          onClick={() => go(i - 1)}
          aria-label={t("common.previous")}
        >
          <ChevronLeft aria-hidden="true" />
        </button>
        <div className="flex flex-1 items-center justify-center gap-3">
          <span className="flex gap-1" aria-hidden="true">
            {LESSONS.map((l, n) => (
              <span
                key={l.key}
                className={cn("h-1.5 w-5 rounded-chip", n <= i ? "bg-trust" : "bg-line")}
              />
            ))}
          </span>
          <span className="font-semibold whitespace-nowrap text-ink-secondary">
            {i + 1} / {LESSONS.length}
          </span>
        </div>
        <button
          type="button"
          className={ARROW}
          onClick={() => go(i + 1)}
          aria-label={t("common.next")}
        >
          <ChevronRight aria-hidden="true" />
        </button>
      </div>

      <div className="overflow-hidden" aria-live="polite">
        <article
          className="touch-pan-y space-y-2.5 rounded-card border border-line bg-surface p-4 shadow-card select-none"
          style={{
            transform: `translateX(${dx}px) rotate(${dx / 25}deg)`,
            transition:
              start.current === null ? "transform var(--duration-fade) var(--ease-out)" : "none",
          }}
          onPointerDown={(e) => {
            // Let taps on the card's links through; only drags on the card swipe it.
            if ((e.target as HTMLElement).closest("a,button")) return;
            start.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => start.current !== null && setDx(e.clientX - start.current)}
          onPointerUp={() => {
            const d = dx;
            start.current = null;
            if (d < -90) go(i + 1);
            else if (d > 90) go(i - 1);
            else setDx(0);
          }}
          onPointerCancel={() => {
            start.current = null;
            setDx(0);
          }}
          aria-roledescription={t("learn.card")}
          aria-label={`${i + 1} / ${LESSONS.length}: ${title}`}
        >
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-chip",
                lesson.tint,
                lesson.ink,
              )}
            >
              <lesson.Icon className="size-6" aria-hidden="true" />
            </span>
            <h2 className="text-h2 font-bold">{title}</h2>
          </div>

          {lesson.url ? (
            <>
              {/* What the scammer said. "Real case" sits on the bubble's top edge. */}
              <figure className="relative space-y-1 rounded-panel rounded-tl-sm bg-canvas p-3 pt-3.5">
                <figcaption className="flex items-center gap-1.5 text-small font-semibold text-ink-secondary">
                  <MapPin className="size-4 shrink-0" aria-hidden="true" />
                  {t(k("place"))}
                  <span className="absolute -top-3 right-3 rounded-chip bg-danger px-2 text-small font-semibold text-on-color">
                    {t("learn.real")}
                  </span>
                </figcaption>
                <blockquote className="font-semibold text-ink">{shown}</blockquote>
              </figure>

              {/* What happened, and the news report it comes from. */}
              <p className="text-small">
                {t(k("happened"))}{" "}
                <a
                  href={lesson.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-trust underline underline-offset-2"
                >
                  {t(k("src"))}
                  <ExternalLink className="ml-1 inline size-3.5 align-[-2px]" aria-hidden="true" />
                </a>
              </p>

              <div>
                <h3 className="text-small font-bold text-ink-secondary">{t("learn.spot")}</h3>
                <ul className="mt-1 space-y-1 text-small">
                  {list.map((x) => (
                    <li key={x} className="flex gap-2">
                      <TriangleAlert
                        className="mt-1 size-4 shrink-0 text-caution"
                        aria-hidden="true"
                      />
                      <span className="min-w-0">{x}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            // The 3 rules: numbered, larger, one per line.
            <ol className="space-y-2">
              {list.map((x, n) => (
                <li key={x} className="flex items-start gap-3 font-semibold">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-chip bg-trust text-small font-bold text-on-color">
                    {n + 1}
                  </span>
                  <span className="min-w-0">{x}</span>
                </li>
              ))}
            </ol>
          )}

          <div className="flex gap-2 rounded-panel bg-safe-tint p-3">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-safe" aria-hidden="true" />
            <p className="min-w-0">
              {lesson.url && <span className="font-bold text-safe">{t("learn.do")}: </span>}
              {todo}
            </p>
          </div>

          <Button asChild variant="outline" icon={Share2}>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
              target="_blank"
              rel="noreferrer"
            >
              {t("onboarding.shareWhatsApp")}
            </a>
          </Button>
        </article>
      </div>
    </div>
  );
}
