import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { AppShell, btnClass, Card } from "@/components/eg/Shell";
import { SafewordCard, useSafeword } from "@/components/eg/Bits";
import { useStore, type VaultItem } from "@/lib/store";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/vault")({
  head: () => pageHead("Vault", "Your family word and private questions, locked on this phone."),
  component: () => (
    <AppShell>
      <VaultScreen />
    </AppShell>
  ),
});

const inputCls = "min-h-14 w-full rounded-2xl border-2 border-input bg-card px-4 text-lg";

function VaultScreen() {
  const { t, data, saveVault, newId } = useStore();
  const { changeTime } = useSafeword();
  const [editing, setEditing] = useState<VaultItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const items = data.vault;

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
    <div className="space-y-5">
      <h1 className="text-[2rem] font-black">{t("vault.title")}</h1>
      <SafewordCard />
      <section
        className="rounded-2xl border-2 border-dashed border-input bg-muted p-5"
        aria-label={t("vault.tomorrow")}
      >
        <p className="font-semibold text-muted-foreground">{t("vault.tomorrow")}</p>
        <p
          className="my-1 text-[2.2rem] font-black tracking-[0.3em] text-muted-foreground"
          aria-hidden="true"
        >
          • • • • •
        </p>
        <p className="font-semibold text-muted-foreground">
          🌙 {t("vault.reveals", { time: changeTime })}
        </p>
      </section>

      <section aria-labelledby="vq" className="space-y-3">
        <h2 id="vq" className="text-[1.5rem] font-extrabold">
          {t("vault.questions")}
        </h2>
        <p className="flex items-center gap-2 text-base text-muted-foreground">
          <Lock className="h-5 w-5" aria-hidden="true" /> {t("vault.locked")}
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
              <li key={it.id} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
                <p className="text-sm font-semibold text-muted-foreground">
                  {t("onboarding.q", { n: i + 1 })}
                </p>
                <p className="text-lg font-bold">{it.q}</p>
                <p className="mt-1 text-secondary font-bold">→ {it.a}</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    className={btnClass("outline", "text-lg")}
                    onClick={() => setEditing(it)}
                    aria-label={`${t("common.edit")}: ${it.q}`}
                  >
                    <Pencil className="h-5 w-5" aria-hidden="true" />
                    {t("common.edit")}
                  </button>
                  <button
                    type="button"
                    className={btnClass("muted", "text-lg")}
                    disabled={busy}
                    aria-label={`${t("common.delete")}: ${it.q}`}
                    onClick={() => {
                      if (items.length <= 1) return setErr(t("vault.minErr"));
                      if (window.confirm(t("vault.deleteConfirm")))
                        void save(items.filter((x) => x.id !== it.id));
                    }}
                  >
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                    {t("common.delete")}
                  </button>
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
        {err && (
          <p role="alert" className="font-semibold text-primary">
            ⚠️ {err}
          </p>
        )}
        {items.length < 5 ? (
          !editing && (
            <button
              type="button"
              className={btnClass("secondary")}
              onClick={() => setEditing({ id: newId(), q: "", a: "" })}
            >
              <Plus className="h-6 w-6" aria-hidden="true" />
              {t("vault.add")}
            </button>
          )
        ) : (
          <p className="text-muted-foreground">{t("vault.max")}</p>
        )}
      </section>

      <details className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <summary className="min-h-14 cursor-pointer text-xl font-bold leading-[3.5rem]">
          💡 {t("vault.howTitle")}
        </summary>
        <div className="space-y-3 pt-2">
          <p>{t("vault.how1")}</p>
          <p className="font-bold">{t("vault.how2")}</p>
          <p>{t("vault.how4")}</p>
          <p>{t("vault.how3")}</p>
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
    <Card className="space-y-3 border-2 border-secondary">
      <label className="block space-y-1">
        <span className="font-bold">{t("onboarding.q", { n: "" }).trim()}</span>
        <input
          className={inputCls}
          value={item.q}
          maxLength={120}
          onChange={(e) => onChange({ ...item, q: e.target.value })}
          placeholder={t("onboarding.q1ph")}
        />
      </label>
      <label className="block space-y-1">
        <span className="font-bold">{t("onboarding.a", { n: "" }).trim()}</span>
        <input
          className={inputCls}
          value={item.a}
          maxLength={80}
          onChange={(e) => onChange({ ...item, a: e.target.value })}
          placeholder={t("onboarding.aph")}
          autoComplete="off"
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className={btnClass("primary")}
          disabled={busy || !ok}
          onClick={onSave}
        >
          {busy ? t("common.saving") : t("common.save")}
        </button>
        <button type="button" className={btnClass("muted")} disabled={busy} onClick={onCancel}>
          {t("common.cancel")}
        </button>
      </div>
    </Card>
  );
}
