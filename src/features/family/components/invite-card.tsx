import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Clock, Copy, MessageCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Message } from "@/components/ui/message";
import { useToast } from "@/components/ui/toast";
import { useStore } from "@/features/family/store";
import { formatSeed } from "@/features/security/safeword";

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
              variant="outline"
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
        <Button variant="outline" icon={RefreshCw} loading={busy} onClick={make}>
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
