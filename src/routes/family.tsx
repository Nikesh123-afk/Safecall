import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Send, UserCheck, UserPlus, Users } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Message } from "@/components/ui/message";
import { PageHeader } from "@/components/ui/page-header";
import { useToast } from "@/components/ui/toast";
import { AddMemberForm } from "@/features/family/components/add-member-form";
import { ChangeCode } from "@/features/family/components/change-code";
import { InviteCard } from "@/features/family/components/invite-card";
import { MemberActions } from "@/features/family/components/member-actions";
import { MemberRow } from "@/features/family/components/member-row";
import { ReminderSetting } from "@/features/family/components/reminder-setting";
import { useStore } from "@/features/family/store";
import { syncEnabled } from "@/features/family/sync";
import { saveErrorKey } from "@/features/security/vault-crypto";
import { usePageTitle } from "@/hooks/use-page-title";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/family")({
  head: () => pageHead("Family", "Your family circle: check-ins, real phone numbers and invites."),
  component: () => (
    <AppShell>
      <FamilyScreen />
    </AppShell>
  ),
});

/**
 * /family: the family circle. From top to bottom: "I'm safe" check-in, every member with
 * their last check-in and actions, add a member by hand, invite a phone, then the safety
 * settings (daily reminder, change family code) and the optional account.
 */
function FamilyScreen() {
  const { t, data, checkIn, removeMember, synced, account } = useStore();
  const [showInvite, setShowInvite] = useState(false);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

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
      setMsg(t(saveErrorKey()));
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

      {/* Only "me" so far: invite someone first. */}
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
      <ul className="divide-y divide-line rounded-card border border-line bg-surface px-4">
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
      <p className="text-small text-ink-secondary">
        {t(synced ? "family.syncNoteOn" : "family.syncNote")}
      </p>

      {adding ? (
        <AddMemberForm busy={busy} run={run} onClose={() => setAdding(false)} />
      ) : (
        <Button variant="outline" icon={UserPlus} onClick={() => setAdding(true)}>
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

      <section aria-labelledby="safety-title" className="space-y-4 border-t border-line pt-6">
        <h2 id="safety-title" className="text-h2 font-bold">
          {t("family.securityT")}
        </h2>
        <ReminderSetting />
        {/* Offline families must share the new key by hand, so the invite opens afterwards. */}
        <ChangeCode onDone={() => setShowInvite(!synced)} />
      </section>

      {syncEnabled && (
        <section aria-labelledby="account-title" className="space-y-3 border-t border-line pt-6">
          <h2 id="account-title" className="text-h2 font-bold">
            {t("account.title")}
          </h2>
          <p>
            {account ? t("account.familyLoggedIn", { email: account }) : t("account.familyText")}
          </p>
          <Button asChild variant="outline" icon={account ? UserCheck : UserPlus}>
            <Link to="/account">{t(account ? "account.manage" : "account.create")}</Link>
          </Button>
        </section>
      )}
    </div>
  );
}
