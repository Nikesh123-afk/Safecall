import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Phone, Save, Send, Trash2, UserPlus, Users, X } from "lucide-react";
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
import { useToast } from "@/components/eg/Toast";
import { Button } from "@/components/eg/Button";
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

  const toast = useToast();
  usePageTitle(t("nav.family"));
  // Success shows as a toast; a failure stays on the page with the error text.
  const run = async (fn: () => Promise<void>, ok = "") => {
    setBusy(true);
    try {
      await fn();
      setMsg("");
      if (ok) toast(ok);
    } catch {
      setMsg(t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t("family.title")} desc={t("family.desc")} />
      <Button
        variant="safe"
        icon={CheckCircle2}
        loading={busy}
        onClick={() => run(() => checkIn(), t("home.checkedIn"))}
      >
        {t("home.checkIn")}
      </Button>
      <Message tone="danger">{msg}</Message>

      {data.members.length <= 1 && (
        <EmptyState
          Icon={Users}
          title={t("family.emptyTitle")}
          text={t("family.emptyText")}
          action={
            <Button variant="trust" icon={Send} onClick={() => setShowInvite(true)}>
              {t("home.inviteFamily")}
            </Button>
          }
        />
      )}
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
      <p className="text-small text-ink-secondary">{t("family.syncNote")}</p>

      {adding ? (
        <Card className="space-y-4 border-2 border-trust">
          <h2 className="text-h2 font-bold">{t("family.addTitle")}</h2>
          <label className="block space-y-1">
            <span className={LABEL}>{t("family.name")}</span>
            <input
              className={INPUT}
              value={form.name}
              maxLength={40}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label className="block space-y-1">
            <span className={LABEL}>{t("family.role")}</span>
            <select
              className={INPUT}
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
            <span className={LABEL}>{t("family.phone")}</span>
            <input
              className={INPUT}
              type="tel"
              inputMode="tel"
              value={form.phone}
              placeholder={t("family.phonePh")}
              maxLength={20}
              onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/[^\d+ ]/g, "") })}
            />
          </label>
          <label className="block space-y-1">
            <span className={LABEL}>{t("family.place")}</span>
            <input
              className={INPUT}
              value={form.place}
              placeholder={t("family.placePh")}
              maxLength={40}
              onChange={(e) => setForm({ ...form, place: e.target.value })}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="trust"
              icon={Save}
              loading={busy}
              disabled={!form.name.trim()}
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
            </Button>
            <Button variant="ghost" icon={X} onClick={() => setAdding(false)}>
              {t("common.cancel")}
            </Button>
          </div>
        </Card>
      ) : (
        <Button variant="secondary" icon={UserPlus} onClick={() => setAdding(true)}>
          {t("family.add")}
        </Button>
      )}

      <Button
        variant="trust"
        icon={Send}
        aria-expanded={showInvite}
        onClick={() => setShowInvite((v) => !v)}
      >
        {t("family.invite")}
      </Button>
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
    <div className="mt-4 grid gap-3">
      {m.phone && (
        <Button asChild variant="secondary" icon={Phone}>
          <a href={`tel:${m.phone}`}>
            {t("family.call")} {m.phone}
          </a>
        </Button>
      )}
      <Button variant="secondary" icon={CheckCircle2} disabled={busy} onClick={onSafe}>
        {t("family.markSafe")}
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost" icon={Trash2} className="text-danger">
            {t("family.remove")}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("family.removeTitle", { name: m.name })}</AlertDialogTitle>
            <AlertDialogDescription>{t("family.removeText")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={onRemove}>{t("family.remove")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
