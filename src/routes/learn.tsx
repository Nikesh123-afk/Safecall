import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Flag,
  HelpCircle,
  MessageCircle,
  Mic,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/ui/page-header";
import { usePageTitle } from "@/hooks/use-page-title";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useStore } from "@/features/family/store";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/learn")({
  head: () =>
    pageHead(
      "Learn",
      "How voice cloning works, the red flags of fake kidnap calls, and what real police never do.",
    ),
  component: () => (
    <AppShell>
      <Learn />
    </AppShell>
  ),
});

/**
 * /learn: three swipeable cards: how voice cloning works, the red flags of fake kidnap scams,
 * and what real police never do. Swipe, or use Back / Next below. Each card can be shared on
 * WhatsApp, so the family learns the signs too.
 */
function Learn() {
  const { t, tl } = useStore();
  const cards = [
    {
      Icon: Mic,
      title: t("learn.c1t"),
      items: tl("learn.c1"),
      tone: "border-trust bg-trust-tint",
      icon: "text-trust",
    },
    {
      Icon: Flag,
      title: t("learn.c2t"),
      items: tl("learn.c2"),
      tone: "border-danger bg-danger-tint",
      icon: "text-danger",
    },
    {
      Icon: ShieldCheck,
      title: t("learn.c3t"),
      items: tl("learn.c3"),
      tone: "border-safe bg-safe-tint",
      icon: "text-safe",
    },
  ];
  const [i, setI] = useState(0);
  const [dx, setDx] = useState(0);
  const start = useRef<number | null>(null);
  const card = cards[i] ?? cards[0]!;
  const go = (n: number) => {
    setDx(0);
    setI((n + cards.length) % cards.length);
  };
  usePageTitle(t("nav.learn"));
  const share = `https://wa.me/?text=${encodeURIComponent(`${t("learn.shareIntro")} ${card.title}\n• ${card.items.join("\n• ")}\n— SafeCall`)}`;

  return (
    <div className="space-y-4">
      <PageHeader title={t("learn.title")} desc={t("learn.desc")} />
      <p className="text-small text-ink-secondary">{t("learn.swipe")}</p>
      <div className="overflow-hidden py-2" aria-live="polite">
        <article
          className={cn("touch-pan-y select-none rounded-card border-2 p-4 shadow-card", card.tone)}
          style={{
            transform: `translateX(${dx}px) rotate(${dx / 25}deg)`,
            transition:
              start.current === null ? "transform var(--duration-fade) var(--ease-out)" : "none",
          }}
          onPointerDown={(e) => {
            // Let taps on the card's own button through; only drags on the card swipe it.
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
          aria-label={`${i + 1} / ${cards.length}: ${card.title}`}
        >
          <card.Icon className={cn("size-12", card.icon)} aria-hidden="true" />
          <h2 className="mt-2 text-h2 font-bold">{card.title}</h2>
          <ul className="mt-4 space-y-3">
            {card.items.map((x) => (
              <li key={x} className="flex gap-3">
                <span aria-hidden="true">•</span>
                <span className="min-w-0">{x}</span>
              </li>
            ))}
          </ul>
          <Button asChild variant="trust" icon={MessageCircle} className="mt-4">
            <a href={share} target="_blank" rel="noreferrer">
              {t("common.share")} (WhatsApp)
            </a>
          </Button>
        </article>
      </div>
      <div className="flex justify-center gap-2" aria-hidden="true">
        {cards.map((_, k) => (
          <span
            key={k}
            className={cn("h-3 rounded-chip", k === i ? "w-8 bg-trust" : "w-3 bg-line")}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="ghost" icon={ArrowLeft} onClick={() => go(i - 1)}>
          {t("common.previous")}
        </Button>
        <Button variant="outline" icon={ArrowRight} onClick={() => go(i + 1)}>
          {t("common.next")}
        </Button>
      </div>
      <Button asChild variant="outline" icon={HelpCircle}>
        <Link to="/help">{t("help.more")}</Link>
      </Button>
    </div>
  );
}
