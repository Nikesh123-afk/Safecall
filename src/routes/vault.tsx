import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  KeyRound,
  Lightbulb,
  Lock,
  Moon,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  AppShell,
  Card,
  EmptyState,
  INPUT,
  LABEL,
  Message,
  PageHeader,
  usePageTitle,
} from "@/components/eg/Shell";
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
import { Button } from "@/components/eg/Button";
import { SafewordCard, useSafeword } from "@/components/eg/Bits";
import { useStore, type VaultItem } from "@/lib/store";
import { isWeakAnswer } from "@/lib/safeword";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/vault")({
  head: () => pageHead("Vault", "Your family word and private questions, locked on this phone."),
  component: () => (
    <AppShell>
      <VaultScreen />
    </AppShell>
  ),
});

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
      setErr(t("common.error"));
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
                    variant="secondary"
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
