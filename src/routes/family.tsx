import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Phone, UserPlus } from "lucide-react";
import { AppShell, btnClass, Card } from "@/components/eg/Shell";
import { InviteCard, MemberRow } from "@/components/eg/Bits";
import { ROLES, useStore, type Member, type Role } from "@/lib/store";
import { pageHead } from "@/lib/seo";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/family")({
  head: () => pageHead("Family", "Your family circle: check-ins, real phone numbers and invites."),
  component: () => (
    <AppShell>
      <FamilyScreen />
    </AppShell>
  ),
});

const inputCls = "min-h-14 w-full rounded-2xl border-2 border-input bg-card px-4 text-lg";

function FamilyScreen() {
  const { t, data, checkIn, removeMember, addMember } = useStore();
  const [showInvite, setShowInvite] = useState(false);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState<{ name: string; role: Role; phone: string; place: string }>({
    name: "",
    role: "son",
    phone: "",
    place: "",
  });

  const run = async (fn: () => Promise<void>, ok = "") => {
    setBusy(true);
    try {
      await fn();
      setMsg(ok);
    } catch {
      setMsg(t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-[2rem] font-black">{t("family.title")}</h1>
      <button
        type="button"
        disabled={busy}
        className={btnClass("success", "min-h-16")}
        onClick={() => run(() => checkIn(), t("home.checkedIn"))}
      >
        {t("home.checkIn")}
      </button>
      <p role="status" className="min-h-6 text-center font-semibold text-success">
        {msg}
      </p>

      <ul className="grid gap-3">
        {data.members.map((m) => (
          <MemberRow key={m.id} m={m}>
            {!m.isMe && (
              <MemberActions
                m={m}
                busy={busy}
                onSafe={() => run(() => checkIn(m.id))}
                onRemove={() => run(() => removeMember(m.id))}
              />
            )}
          </MemberRow>
        ))}
      </ul>
      <p className="text-base text-muted-foreground">{t("family.syncNote")}</p>

      {adding ? (
        <Card className="space-y-3 border-2 border-secondary">
          <h2 className="text-xl font-bold">{t("family.addTitle")}</h2>
          <label className="block space-y-1">
            <span className="font-bold">{t("family.name")}</span>
            <input
              className={inputCls}
              value={form.name}
              maxLength={40}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-bold">{t("family.role")}</span>
            <select
              className={inputCls}
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {t(`roles.${r}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="font-bold">{t("family.phone")}</span>
            <input
              className={inputCls}
              type="tel"
              inputMode="tel"
              value={form.phone}
              placeholder={t("family.phonePh")}
              maxLength={20}
              onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/[^\d+ ]/g, "") })}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-bold">{t("family.place")}</span>
            <input
              className={inputCls}
              value={form.place}
              placeholder={t("family.placePh")}
              maxLength={40}
              onChange={(e) => setForm({ ...form, place: e.target.value })}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={btnClass("primary")}
              disabled={busy || !form.name.trim()}
              onClick={() =>
                run(async () => {
                  await addMember({
                    name: form.name.trim(),
                    role: form.role,
                    ...(form.phone.trim() ? { phone: form.phone.replace(/\s/g, "") } : {}),
                    ...(form.place.trim() ? { place: form.place.trim() } : {}),
                  });
                  setAdding(false);
                  setForm({ name: "", role: "son", phone: "", place: "" });
                })
              }
            >
              {t("common.save")}
            </button>
            <button type="button" className={btnClass("muted")} onClick={() => setAdding(false)}>
              {t("common.cancel")}
            </button>
          </div>
        </Card>
      ) : (
        <button type="button" className={btnClass("outline")} onClick={() => setAdding(true)}>
          <UserPlus className="h-6 w-6" aria-hidden="true" />
          {t("family.add")}
        </button>
      )}

      <button
        type="button"
        className={btnClass("secondary")}
        aria-expanded={showInvite}
        onClick={() => setShowInvite((v) => !v)}
      >
        📨 {t("family.invite")}
      </button>
      {showInvite && (
        <div className="space-y-3">
          <p>{t("family.inviteText")}</p>
          <InviteCard />
        </div>
      )}
    </div>
  );
}

function MemberActions({
  m,
  busy,
  onSafe,
  onRemove,
}: {
  m: Member;
  busy: boolean;
  onSafe: () => void;
  onRemove: () => void;
}) {
  const { t } = useStore();
  return (
    <div className="mt-3 grid gap-2">
      {m.phone && (
        <a href={`tel:${m.phone}`} className={btnClass("outline", "text-lg")}>
          <Phone className="h-5 w-5" aria-hidden="true" />
          {t("family.call")} {m.phone}
        </a>
      )}
      <button
        type="button"
        disabled={busy}
        className={btnClass("muted", "text-lg")}
        onClick={onSafe}
      >
        ✅ {t("family.markSafe")}
      </button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <button
            type="button"
            className="min-h-14 rounded-3xl text-lg font-bold text-primary underline underline-offset-4"
          >
            {t("family.remove")}
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl">
              {t("family.removeTitle", { name: m.name })}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-lg">
              {t("family.removeText")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className={btnClass("muted")}>
              {t("common.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction className={btnClass("primary")} onClick={onRemove}>
              {t("family.remove")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
