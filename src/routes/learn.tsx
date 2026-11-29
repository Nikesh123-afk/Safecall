import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { AppShell, btnClass } from "@/components/eg/Shell";
import { useStore } from "@/lib/store";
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

function Learn() {
  const { t, tl } = useStore();
  const cards = [
    {
      e: "🎙️",
      title: t("learn.c1t"),
      items: tl("learn.c1"),
      tone: "bg-secondary-soft border-brand-blue",
    },
    {
      e: "🚩",
      title: t("learn.c2t"),
      items: tl("learn.c2"),
      tone: "bg-primary-soft border-brand-red",
    },
    {
      e: "👮",
      title: t("learn.c3t"),
      items: tl("learn.c3"),
      tone: "bg-success-soft border-brand-green",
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
  const share = `https://wa.me/?text=${encodeURIComponent(`${t("learn.shareIntro")} ${card.title}\n• ${card.items.join("\n• ")}\n— SafeCall`)}`;

  return (
    <div className="space-y-4">
      <h1 className="text-[2rem] font-black">{t("learn.title")}</h1>
      <p className="text-muted-foreground">{t("learn.swipe")}</p>
      <div className="overflow-hidden py-2" aria-live="polite">
        <article
          className={`touch-pan-y select-none rounded-2xl border-2 p-5 shadow-soft ${card.tone}`}
          style={{
            transform: `translateX(${dx}px) rotate(${dx / 25}deg)`,
            transition: start.current === null ? "transform 200ms ease" : "none",
          }}
          onPointerDown={(e) => {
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
          aria-roledescription="card"
          aria-label={`${i + 1} / ${cards.length}: ${card.title}`}
        >
          <div aria-hidden="true" className="text-5xl">
            {card.e}
          </div>
          <h2 className="mt-2 text-[1.6rem] font-extrabold leading-tight">{card.title}</h2>
          <ul className="mt-4 space-y-3">
            {card.items.map((x) => (
              <li key={x} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 text-lg">
                <span aria-hidden="true">•</span>
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </article>
      </div>
      <div className="flex justify-center gap-2" aria-hidden="true">
        {cards.map((_, k) => (
          <span
            key={k}
            className={`h-3 rounded-full ${k === i ? "w-8 bg-secondary" : "w-3 bg-border"}`}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={btnClass("muted")} onClick={() => go(i - 1)}>
          ← {t("common.previous")}
        </button>
        <button type="button" className={btnClass("outline")} onClick={() => go(i + 1)}>
          {t("common.next")} →
        </button>
      </div>
      <a href={share} target="_blank" rel="noreferrer" className={btnClass("success")}>
        💬 {t("common.share")} (WhatsApp)
      </a>
    </div>
  );
}
