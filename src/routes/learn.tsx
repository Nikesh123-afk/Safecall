import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Flag,
  MessageCircle,
  Mic,
  ShieldCheck,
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
      "How voice cloning works, the red flags of fake kidnap calls, and what real police never do.",
    ),
  component: () => (
    <AppShell>
      <Learn />
    </AppShell>
  ),
});

const ARROW =
  "pressable flex size-12 shrink-0 items-center justify-center rounded-button border border-line bg-surface text-trust shadow-card hover:bg-trust-tint";

/**
 * /learn: three short lessons (how voice cloning works, the red flags of fake kidnap scams,
 * what real police never do), in the same white cards as the rest of the app. The lesson
 * number and the arrows sit above the card so they are always on screen; the card can also be
 * swiped. Each lesson can be shared on WhatsApp, so the family learns the signs too.
 */
function Learn() {
  const { t, tl } = useStore();
  const cards: { Icon: LucideIcon; title: string; items: string[]; tint: string; ink: string }[] = [
    {
      Icon: Mic,
      title: t("learn.c1t"),
      items: tl("learn.c1"),
      tint: "bg-trust-tint",
      ink: "text-trust",
    },
    {
      Icon: Flag,
      title: t("learn.c2t"),
      items: tl("learn.c2"),
      tint: "bg-danger-tint",
      ink: "text-danger",
    },
    {
      Icon: ShieldCheck,
      title: t("learn.c3t"),
      items: tl("learn.c3"),
      tint: "bg-safe-tint",
      ink: "text-safe",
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
    <div className="space-y-3">
      <h1 className="text-h1 font-bold">{t("learn.title")}</h1>

      {/* Lesson n of 3, with the arrows: always visible above the card. */}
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
            {cards.map((_, k) => (
              <span
                key={k}
                className={cn("h-1.5 w-7 rounded-chip", k <= i ? "bg-trust" : "bg-line")}
              />
            ))}
          </span>
          <span className="font-semibold text-ink-secondary">
            {i + 1} / {cards.length}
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
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-chip",
                card.tint,
                card.ink,
              )}
            >
              <card.Icon className="size-6" aria-hidden="true" />
            </span>
            <h2 className="text-h2 font-bold">{card.title}</h2>
          </div>
          <ul className="space-y-1 text-small">
            {card.items.map((x) => (
              <li key={x} className="flex gap-2">
                <CircleCheck
                  className={cn("mt-0.5 size-4 shrink-0", card.ink)}
                  aria-hidden="true"
                />
                <span className="min-w-0">{x}</span>
              </li>
            ))}
          </ul>
          <Button asChild variant="outline" icon={MessageCircle}>
            <a href={share} target="_blank" rel="noreferrer">
              {t("onboarding.shareWhatsApp")}
            </a>
          </Button>
        </article>
      </div>
    </div>
  );
}
