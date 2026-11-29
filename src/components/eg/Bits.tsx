import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Lock } from "lucide-react";
import { useStore, type Member } from "@/lib/store";
import { nextSafewordChange, safewordFor } from "@/lib/safeword";
import { btnClass, Card } from "./Shell";

const LOCALES = { en: "en-IN", ne: "ne-NP", hi: "hi-IN" } as const;

/**
 * The one place screens get today's safeword (Home card, Panic flow, Vault), all through
 * getTodaysSafeword. Re-computes on the store's 30s clock, so the word flips without a reload.
 * changeTime is when it next changes (00:00 UTC) in this phone's local time, e.g. "5:45 AM".
 */
export function useSafeword(): { word: string; changeTime: string } {
  const { data, now, lang } = useStore();
  return {
    word: data.circle ? safewordFor(data.circle.seed) : "",
    changeTime: nextSafewordChange(now).toLocaleTimeString(LOCALES[lang], {
      hour: "numeric",
      minute: "2-digit",
    }),
  };
}

export function SafewordCard() {
  const { t } = useStore();
  const { word, changeTime } = useSafeword();
  const label = t("home.safewordLabel", { time: changeTime });
  return (
    <section
      className="rounded-2xl bg-secondary p-5 text-secondary-foreground shadow-soft"
      aria-label={label}
    >
      <p className="text-base font-semibold">{label}</p>
      <p
        className="my-2 flex items-center gap-3 break-all text-[2.7rem] font-black leading-tight tracking-wide"
        data-testid="safeword"
      >
        <Lock className="h-8 w-8 shrink-0" aria-hidden="true" /> {word}
      </p>
      <p className="text-base">{t("home.safewordHint")}</p>
    </section>
  );
}

const ONE_DAY = 24 * 3600000;
export function statusOf(m: Member, now: number): "ok" | "old" | "none" {
  if (m.lastCheckIn === null) return "none";
  return now - m.lastCheckIn < ONE_DAY ? "ok" : "old";
}

export function MemberRow({ m, children }: { m: Member; children?: React.ReactNode }) {
  const { t, ago, now } = useStore();
  const st = statusOf(m, now);
  const dot =
    st === "ok" ? "bg-brand-green" : st === "old" ? "bg-brand-amber" : "bg-muted-foreground";
  const icon = st === "ok" ? "✅" : st === "old" ? "🕒" : "❔";
  return (
    <li className="min-w-0 rounded-2xl border border-border bg-card p-4">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <span
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-secondary-soft text-2xl font-black text-secondary"
        >
          {m.name.trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg font-bold">
            {m.name}, {t(`roles.${m.role}`)}{" "}
            {m.isMe && <span className="font-normal text-muted-foreground">({t("home.you")})</span>}
          </p>
          <p className="flex items-center gap-2 text-base text-muted-foreground">
            <span
              className={`inline-block h-3 w-3 shrink-0 rounded-full ${dot}`}
              aria-hidden="true"
            />
            <span>
              {icon} {st !== "none" && `${t("home.safe")}, `}
              {ago(m.lastCheckIn)}
              {m.place ? ` · ${m.place}` : ""}
            </span>
          </p>
        </div>
      </div>
      {children}
    </li>
  );
}

export function ProgressDots({ step, total }: { step: number; total: number }) {
  const { t } = useStore();
  return (
    <div
      className="flex items-center justify-center gap-3"
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={step}
      aria-label={t("common.stepOf", { n: step, total })}
    >
      <div className="flex gap-2" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-3 rounded-full ${i < step ? "w-8 bg-secondary" : "w-3 bg-border"}`}
          />
        ))}
      </div>
      <span className="text-base font-semibold text-muted-foreground">
        {t("common.stepOf", { n: step, total })}
      </span>
    </div>
  );
}

export function shareOrCopy(text: string): Promise<"shared" | "copied"> {
  if (navigator.share) return navigator.share({ text }).then(() => "shared" as const);
  return navigator.clipboard.writeText(text).then(() => "copied" as const);
}

export function InviteCard() {
  const { data, inviteCode, t } = useStore();
  const [msg, setMsg] = useState("");
  if (!data.circle) return null;
  const url = `${window.location.origin}/onboarding?join=${data.circle.seed}&code=${inviteCode}`;
  const text = t("onboarding.shareText", { key: data.circle.seed, code: inviteCode, url });
  return (
    <Card className="text-center">
      <div className="mx-auto w-fit rounded-2xl bg-card p-3 ring-2 ring-border">
        <QRCodeSVG value={url} size={180} level="M" title={t("family.invite")} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-secondary-soft p-3">
          <dt className="text-sm font-semibold text-muted-foreground">
            {t("onboarding.familyKey")}
          </dt>
          <dd className="font-mono text-2xl font-black tracking-widest" data-testid="family-key">
            {data.circle.seed}
          </dd>
        </div>
        <div className="rounded-2xl bg-secondary-soft p-3">
          <dt className="text-sm font-semibold text-muted-foreground">
            {t("onboarding.inviteCode")}
          </dt>
          <dd className="font-mono text-2xl font-black tracking-widest" data-testid="invite-code">
            {inviteCode}
          </dd>
        </div>
      </dl>
      <button
        type="button"
        className={btnClass("secondary", "mt-4")}
        onClick={() =>
          shareOrCopy(text)
            .then((r) => setMsg(r === "copied" ? t("common.copied") : ""))
            .catch(() => undefined)
        }
      >
        📤 {t("common.share")}
      </button>
      <p role="status" className="mt-2 min-h-6 font-semibold text-success">
        {msg}
      </p>
    </Card>
  );
}

export function InstallBanner() {
  const { installPrompt, t } = useStore();
  const [hidden, setHidden] = useState(false);
  if (!installPrompt || hidden) return null;
  return (
    <Card className="mt-4 border-2 border-secondary">
      <p className="text-xl font-bold">📲 {t("install.title")}</p>
      <p className="mt-1">{t("install.text")}</p>
      <div className="mt-3 grid gap-2">
        <button
          type="button"
          className={btnClass("secondary")}
          onClick={() => installPrompt().catch(() => undefined)}
        >
          {t("install.button")}
        </button>
        <button type="button" className={btnClass("muted")} onClick={() => setHidden(true)}>
          {t("install.later")}
        </button>
      </div>
    </Card>
  );
}

export function Confetti() {
  const colors = ["bg-brand-red", "bg-brand-blue", "bg-brand-green", "bg-brand-amber"];
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {Array.from({ length: 36 }, (_, i) => (
        <span
          key={i}
          className={`animate-eg-fall absolute top-0 h-3 w-2 rounded-sm ${colors[i % 4]}`}
          style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.15}s` }}
        />
      ))}
    </div>
  );
}
