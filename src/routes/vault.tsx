import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  KeyRound,
  Lightbulb,
  Lock,
  Moon,
  Pencil,
  Plus,
  Save,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { INPUT, LABEL } from "@/components/ui/form-styles";
import { Message } from "@/components/ui/message";
import { PageHeader } from "@/components/ui/page-header";
import { useOnline } from "@/hooks/use-online";
import { usePageTitle } from "@/hooks/use-page-title";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DailyQuestionsCard } from "@/features/security/components/daily-questions-card";
import { SafewordCard } from "@/features/security/components/safeword-card";
import { useSafeword } from "@/features/security/use-safeword";
import { useStore } from "@/features/family/store";
import { type VaultItem } from "@/features/family/types";
import { saveErrorKey } from "@/features/security/vault-crypto";
import { isWeakAnswer } from "@/features/security/safeword";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/vault")({
  head: () => pageHead("Vault", "Your family word and private questions, locked on this phone."),
  component: () => (
    <AppShell back>
      <VaultScreen />
    </AppShell>
  ),
});

/**
 * /vault: everything secret, in one place. Today's family word (and when tomorrow's arrives),
 * today's 5 SafeCall questions, and the family's own questions, which can be edited here
 * (1 to 5 of them). Questions are encrypted on this phone and, with sync on, shared with the
 * family.
 */
function VaultScreen() {
  const { t, data, saveVault, newId } = useStore();
  const { changeTime } = useSafeword();
  const [editing, setEditing] = useState<VaultItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const items = data.vault;
  // Question waiting for the user to confirm its deletion (shown in a dialog).
  const [confirmDelete, setConfirmDelete] = useState<VaultItem | null>(null);
  usePageTitle(t("nav.vault"));

  const save = async (next: VaultItem[]) => {
    setBusy(true);
    setErr("");
    try {
      await saveVault(next);
      setEditing(null);
    } catch {
      setErr(t(saveErrorKey()));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t("vault.title")} desc={t("vault.desc")} />
      <SafewordCard />
      <section
        className="rounded-card border-2 border-dashed border-ink-secondary bg-surface p-4"
        aria-label={t("vault.tomorrow")}
      >
        <p className="text-small font-semibold text-ink-secondary">{t("vault.tomorrow")}</p>
        <p className="my-1 text-safeword font-bold text-ink-secondary" aria-hidden="true">
          • • • • •
        </p>
        <p className="flex items-center gap-2 text-small font-semibold text-ink-secondary">
          <Moon className="shrink-0" aria-hidden="true" />{" "}
          {t("vault.reveals", { time: changeTime })}
        </p>
      </section>

      <DailyQuestionsCard />

      <section aria-labelledby="vq" className="space-y-3">
        <h2 id="vq" className="text-h2 font-bold">
          {t("vault.questions")}
        </h2>
        <p className="flex items-center gap-2 text-small text-ink-secondary">
          <Lock className="shrink-0 text-trust" aria-hidden="true" /> {t("vault.locked")}
        </p>
        <ul className="grid gap-3">
          {items.map((it, i) =>
            editing?.id === it.id ? (
              <li key={it.id}>
                <Editor
                  item={editing}
                  onChange={setEditing}
                  onSave={() => save(items.map((x) => (x.id === it.id ? editing : x)))}
                  onCancel={() => setEditing(null)}
                  busy={busy}
                />
              </li>
            ) : (
              <li
                key={it.id}
                className="rounded-card border border-line bg-surface p-4 shadow-card"
              >
                <p className="text-small font-semibold text-ink-secondary">
                  {t("onboarding.q", { n: i + 1 })}
                </p>
                <p className="font-semibold">{it.q}</p>
                <p className="mt-1 flex items-center gap-2 font-bold text-trust">
                  <ArrowRight className="size-5 shrink-0" aria-hidden="true" /> {it.a}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <Button
                    variant="outline"
                    icon={Pencil}
                    onClick={() => setEditing(it)}
                    aria-label={`${t("common.edit")}: ${it.q}`}
                  >
                    {t("common.edit")}
                  </Button>
                  <Button
                    variant="ghost"
                    icon={Trash2}
                    className="text-danger"
                    disabled={busy}
                    aria-label={`${t("common.delete")}: ${it.q}`}
                    onClick={() => {
                      if (items.length <= 1) return setErr(t("vault.minErr"));
                      setConfirmDelete(it);
                    }}
                  >
                    {t("common.delete")}
                  </Button>
                </div>
              </li>
            ),
          )}
          {editing && !items.some((x) => x.id === editing.id) && (
            <li>
              <Editor
                item={editing}
                onChange={setEditing}
                onSave={() => save([...items, editing])}
                onCancel={() => setEditing(null)}
                busy={busy}
              />
            </li>
          )}
        </ul>
        {items.length === 0 && !editing && (
          <EmptyState Icon={KeyRound} title={t("vault.emptyTitle")} text={t("vault.emptyText")} />
        )}
        {items.length > 0 && <ShareStatus />}
        <Message tone="danger">{err}</Message>
        <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("vault.deleteConfirm")}</AlertDialogTitle>
              <AlertDialogDescription>“{confirmDelete?.q}”</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  const target = confirmDelete;
                  if (target) void save(items.filter((x) => x.id !== target.id));
                }}
              >
                {t("common.delete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {items.length < 5 ? (
          !editing && (
            <Button
              variant="trust"
              icon={Plus}
              onClick={() => setEditing({ id: newId(), q: "", a: "" })}
            >
              {t("vault.add")}
            </Button>
          )
        ) : (
          <p className="text-ink-secondary">{t("vault.max")}</p>
        )}
      </section>

      <details className="rounded-card border border-line bg-surface p-4 shadow-card">
        <summary className="flex min-h-14 cursor-pointer items-center gap-2 rounded-button font-semibold">
          <Lightbulb className="shrink-0 text-trust" aria-hidden="true" />
          {t("vault.howTitle")}
        </summary>
        <div className="space-y-3 pt-2">
          <p>{t("vault.how1")}</p>
          <p className="font-semibold">{t("vault.how2")}</p>
          <p>{t("vault.how4")}</p>
          <p>{t("vault.how3")}</p>
          <p className="font-semibold">{t("onboarding.ruleText")}</p>
        </div>
      </details>
    </div>
  );
}

/**
 * Whether the family's questions have reached the other phones: waiting for internet, sending,
 * shared, or (no sync server) kept on this phone only. The demo family counts as synced.
 */
function ShareStatus() {
  const { t, demo, synced, circlePending, syncState } = useStore();
  const online = useOnline();
  const [Icon, text, tone] =
    !synced && !demo
      ? [Smartphone, t("vault.localOnly"), "text-ink-secondary"]
      : circlePending
        ? online && syncState !== "offline"
          ? [Clock, t("vault.shareSending"), "text-ink-secondary"]
          : [Clock, t("vault.shareWait"), "text-caution"]
        : [CheckCircle2, t("vault.shared"), "text-safe"];
  return (
    <p
      role="status"
      data-testid="share-status"
      className={`flex items-start gap-2 text-small font-semibold ${tone}`}
    >
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      {text}
    </p>
  );
}

/** Edit one question and its answer. Warns (never blocks) when the answer is easy to guess. */
function Editor({
  item,
  onChange,
  onSave,
  onCancel,
  busy,
}: {
  item: VaultItem;
  onChange: (v: VaultItem) => void;
  onSave: () => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const { t } = useStore();
  const ok = item.q.trim() && item.a.trim();
  return (
    <Card className="space-y-4 border-2 border-trust">
      <label className="block space-y-1">
        <span className={LABEL}>{t("onboarding.q", { n: "" }).trim()}</span>
        <input
          className={INPUT}
          value={item.q}
          maxLength={120}
          onChange={(e) => onChange({ ...item, q: e.target.value })}
          placeholder={t("onboarding.q1ph")}
        />
      </label>
      <label className="block space-y-1">
        <span className={LABEL}>{t("onboarding.a", { n: "" }).trim()}</span>
        <input
          className={INPUT}
          value={item.a}
          maxLength={80}
          onChange={(e) => onChange({ ...item, a: e.target.value })}
          placeholder={t("onboarding.aph")}
          autoComplete="off"
        />
      </label>
      {isWeakAnswer(item.a) && (
        <Message tone="caution" role="status">
          {t("onboarding.weakAnswer")}
        </Message>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Button variant="trust" icon={Save} loading={busy} disabled={!ok} onClick={onSave}>
          {t("common.save")}
        </Button>
        <Button variant="ghost" icon={X} disabled={busy} onClick={onCancel}>
          {t("common.cancel")}
        </Button>
      </div>
    </Card>
  );
}
