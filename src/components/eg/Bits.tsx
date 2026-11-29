import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  Clock,
  Copy,
  Eye,
  EyeOff,
  HelpCircle,
  Lock,
  MessageCircle,
  RefreshCw,
  Smartphone,
} from "lucide-react";
import { useStore, type Member } from "@/lib/store";
import { formatDay, formatTime } from "@/lib/i18n";
import { formatSeed, nextSafewordChange, safewordFor } from "@/lib/safeword";
import { Card, Message } from "./Shell";
import { Button } from "./Button";
import { useToast } from "./Toast";
import { cn } from "@/lib/utils";

/**
 * The one place screens get today's safeword (Home card, Panic flow, Vault), all through
 * getTodaysSafeword. Re-computes on the store's 30s clock, so the word flips without a reload.
 * changeTime is when it next changes (00:00 UTC) in this phone's local time, e.g. "5:45 AM".
 */
export function useSafeword(): { word: string; changeTime: string } {
  const { data, now, lang } = useStore();
  return {
    word: data.circle ? safewordFor(data.circle.seed) : "",
    changeTime: formatTime(lang, nextSafewordChange(now)),
  };
}

/** Eye button that hides/shows the family word (someone may be looking at the screen). */
export function HideWordToggle({ hidden, onToggle }: { hidden: boolean; onToggle: () => void }) {
  const { t } = useStore();
  const label = hidden ? t("panic.showWord") : t("panic.hideWord");
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={hidden}
      aria-label={label}
      title={label}
      className="pressable flex size-12 shrink-0 items-center justify-center rounded-button text-trust hover:bg-surface"
    >
      {hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
    </button>
  );
}

/** Today's family word: trust tint, small label, the word at 32px, when it changes, hide toggle. */
export function SafewordCard() {
  const { t, lang, now } = useStore();
  const { word, changeTime } = useSafeword();
  const [hidden, setHidden] = useState(false);
  return (
    <section
      className="rounded-card border-2 border-trust bg-trust-tint p-4"
      aria-label={t("home.wordLabel")}
    >
      <div className="flex items-center gap-2">
        <Lock className="size-5 shrink-0 text-trust" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-small">
          <span className="font-semibold">{t("home.wordLabel")}</span>
          <span className="block text-ink">{formatDay(lang, new Date(now))}</span>
        </p>
        <HideWordToggle hidden={hidden} onToggle={() => setHidden((v) => !v)} />
      </div>
      {hidden ? (
        <p className="text-display font-bold text-ink-secondary" aria-label={t("panic.hidden")}>
          <span aria-hidden="true">• • • • •</span>
        </p>
      ) : (
        <p
          lang="en"
          className="font-display text-display font-bold tracking-safeword break-all text-trust"
          data-testid="safeword"
        >
          {word}
        </p>
      )}
      <p className="mt-1 text-small text-ink">{t("home.wordChanges", { time: changeTime })}</p>
    </section>
  );
}

const ONE_DAY = 24 * 3600000;
export function statusOf(m: Member, now: number): "ok" | "old" | "none" {
  if (m.lastCheckIn === null) return "none";
  return now - m.lastCheckIn < ONE_DAY ? "ok" : "old";
}

/** Status chip: icon + word, never colour alone. */
function StatusChip({ status }: { status: "ok" | "old" | "none" }) {
  const { t } = useStore();
  const c = {
    ok: { Icon: Check, cls: "border-safe bg-safe-tint text-safe", word: t("home.statusSafe") },
    old: {
      Icon: Clock,
      cls: "border-caution bg-caution-tint text-caution",
      word: t("home.chipStale"),
    },
    none: {
      Icon: HelpCircle,
      cls: "border-ink-secondary bg-canvas text-ink-secondary",
      word: t("home.chipNone"),
    },
  }[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-chip border-2 px-2 text-small font-semibold",
        c.cls,
      )}
    >
      <c.Icon className="size-4 shrink-0" aria-hidden="true" />
      {c.word}
    </span>
  );
}

/** Family member row: avatar initial, name + role, relative time, status chip. */
export function MemberRow({ m, children }: { m: Member; children?: React.ReactNode }) {
  const { t, ago, now } = useStore();
  const st = statusOf(m, now);
  return (
    <li className="min-w-0 py-4">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-chip bg-trust-tint text-h2 font-bold text-trust"
        >
          {m.name.trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {m.name}, {t(`roles.${m.role}`)}{" "}
            {m.isMe && <span className="font-normal text-ink-secondary">({t("home.you")})</span>}
          </p>
          <p className="text-small text-ink-secondary">
            {st !== "none" && ago(m.lastCheckIn)}
            {st !== "none" && m.place ? " · " : ""}
            {m.place}
          </p>
          <div className="mt-1">
            <StatusChip status={st} />
          </div>
        </div>
      </div>
      {children}
    </li>
  );
}

/** Segmented progress bar plus "Step 2 of 5" in words. */
export function ProgressDots({ step, total }: { step: number; total: number }) {
  const { t } = useStore();
  return (
    <div
      className="space-y-2"
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={step}
      aria-label={t("common.stepOf", { n: step, total })}
    >
      <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn("h-2 flex-1 rounded-chip", i < step ? "bg-trust" : "bg-line")}
          />
        ))}
      </div>
      <p className="text-small font-semibold text-ink-secondary" aria-hidden="true">
        {t("common.stepOf", { n: step, total })}
      </p>
    </div>
  );
}

export function shareOrCopy(text: string): Promise<"shared" | "copied"> {
  if (navigator.share) return navigator.share({ text }).then(() => "shared" as const);
  return navigator.clipboard.writeText(text).then(() => "copied" as const);
}

/**
 * Invite a family member. Two kinds:
 * - Synced family: a fresh 12-character code that works once, for 10 minutes. The family key
 *   itself is never shown. The QR opens the join page with the code filled in.
 * - Offline family: the family key and its 6-digit check code, with a warning to share them
 *   only in person (anyone who reads them in a chat can work out every daily word).
 */
export function InviteCard() {
  const { synced } = useStore();
  return synced ? <SyncedInvite /> : <OfflineInvite />;
}

function SyncedInvite() {
  const { t, createInvite, now } = useStore();
  const toast = useToast();
  const [inv, setInv] = useState<{ code: string; expiresAt: number } | null>(null);
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [clock, setClock] = useState(now);
  const make = () => {
    setBusy(true);
    setErr(false);
    createInvite()
      .then(setInv)
      .catch(() => setErr(true))
      .finally(() => setBusy(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- one code per opening of the card
  useEffect(make, []);
  useEffect(() => {
    const id = setInterval(() => setClock(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);
  const left = inv ? Math.max(0, Math.ceil((inv.expiresAt - clock) / 60000)) : 0;
  const url = inv ? `${window.location.origin}/onboarding?invite=${inv.code}` : "";
  const text = inv ? t("onboarding.shareTextSync", { url, code: formatSeed(inv.code) }) : "";
  return (
    <Card className="space-y-4 text-center">
      {inv && left > 0 ? (
        <>
          <div className="mx-auto w-fit rounded-card border border-line bg-surface p-3">
            <QRCodeSVG value={url} size={208} level="M" title={t("onboarding.qrLabel")} />
          </div>
          <p className="text-small text-ink-secondary">{t("onboarding.inPerson")}</p>
          <div>
            <p className="text-small font-semibold">{t("onboarding.inviteCode")}</p>
            <p
              lang="en"
              className="font-mono text-h1 font-bold break-all text-trust"
              data-testid="invite-code"
            >
              {formatSeed(inv.code)}
            </p>
            <p className="mt-1 flex items-center justify-center gap-1 text-small text-ink-secondary">
              <Clock className="size-4 shrink-0" aria-hidden="true" />
              {t("onboarding.expiresIn", { min: left })}
            </p>
          </div>
          <div className="grid gap-3">
            <Button
              variant="secondary"
              icon={Copy}
              onClick={() =>
                navigator.clipboard
                  ?.writeText(text)
                  .then(() => toast(t("common.copied")))
                  .catch(() => undefined)
              }
            >
              {t("onboarding.copy")}
            </Button>
            <Button asChild variant="trust" icon={MessageCircle}>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(text)}`}
                target="_blank"
                rel="noreferrer"
              >
                {t("onboarding.shareWhatsApp")}
              </a>
            </Button>
          </div>
        </>
      ) : (
        inv && <Message tone="caution">{t("onboarding.expired")}</Message>
      )}
      {err && <Message tone="danger">{t("onboarding.needsInternet")}</Message>}
      {(!inv || left <= 1 || err) && (
        <Button variant="secondary" icon={RefreshCw} loading={busy} onClick={make}>
          {t("onboarding.newCode")}
        </Button>
      )}
    </Card>
  );
}

function OfflineInvite() {
  const { data, inviteCode, t } = useStore();
  if (!data.circle) return null;
  const url = `${window.location.origin}/onboarding?join=${data.circle.seed}&code=${inviteCode}`;
  const pretty = `${inviteCode.slice(0, 3)} · ${inviteCode.slice(3)}`;
  return (
    <Card className="space-y-4 text-center">
      <div className="mx-auto w-fit rounded-card border border-line bg-surface p-3">
        <QRCodeSVG value={url} size={208} level="M" title={t("onboarding.qrLabel")} />
      </div>
      <p className="text-small text-ink-secondary">{t("onboarding.qrLabel")}</p>
      <div>
        <p className="text-small font-semibold">{t("onboarding.inviteCode")}</p>
        <p
          lang="en"
          className="font-mono text-display font-bold text-trust"
          data-testid="invite-code"
        >
          {pretty}
        </p>
        <p className="mt-1 text-small text-ink-secondary">
          {t("onboarding.familyKey")}:{" "}
          <span lang="en" className="font-mono font-semibold text-ink" data-testid="family-key">
            {formatSeed(data.circle.seed)}
          </span>
        </p>
      </div>
      <Message tone="caution" className="text-left">
        {t("onboarding.chatWarn")}
      </Message>
    </Card>
  );
}

export function InstallBanner() {
  const { installPrompt, t } = useStore();
  const [hidden, setHidden] = useState(false);
  if (!installPrompt || hidden) return null;
  return (
    <Card className="mt-4 border-2 border-trust text-left">
      <p className="flex items-center gap-2 text-h2 font-bold text-ink">
        <Smartphone className="shrink-0 text-trust" aria-hidden="true" /> {t("install.title")}
      </p>
      <p className="mt-1">{t("install.text")}</p>
      <div className="mt-3 grid gap-3">
        <Button variant="trust" onClick={() => installPrompt().catch(() => undefined)}>
          {t("install.button")}
        </Button>
        <Button variant="ghost" onClick={() => setHidden(true)}>
          {t("install.later")}
        </Button>
      </div>
    </Card>
  );
}

/** One short, calm burst of confetti. Nothing at all when the phone asks for reduced motion. */
export function Confetti() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    setShow(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  if (!show) return null;
  const colors = ["bg-danger", "bg-trust", "bg-safe", "bg-caution"];
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {Array.from({ length: 16 }, (_, i) => (
        <span
          key={i}
          className={cn("animate-eg-burst absolute top-0 h-3 w-2 rounded-chip", colors[i % 4])}
          style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 4) * 0.08}s` }}
        />
      ))}
    </div>
  );
}
