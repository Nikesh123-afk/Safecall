import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Plus, QrCode, Send, UserPlus, Users } from "lucide-react";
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
import { useStore } from "@/features/family/store";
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
 * /family, as in the design: the title, the big "I'm safe — tell my family" button, one card
 * with every member and their check-in (tap a member to call, mark safe or remove), the
 * "Invite someone" card, then "Change our family code". While the phone shows the sample
 * family, the last thing is "Set up my own family" (the setup wizard).
 */
function FamilyScreen() {
  const { t, data, checkIn, removeMember, synced, demo } = useStore();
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
    <div className="space-y-4">
      <PageHeader title={t("family.title")} desc={t("family.desc")} />
      <Button
        variant="safe"
        icon={CheckCircle2}
        loading={busy}
        className="min-h-16"
        onClick={() => run(() => checkIn(), t("home.checkedIn"))}
      >
        {t("family.checkIn")}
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
      <ul className="divide-y divide-line rounded-card border border-line bg-surface px-4 shadow-card">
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

      {adding ? (
        <AddMemberForm busy={busy} run={run} onClose={() => setAdding(false)} />
      ) : (
        <Button variant="ghost" icon={UserPlus} onClick={() => setAdding(true)}>
          {t("family.add")}
        </Button>
      )}

      <section
        aria-labelledby="invite-title"
        className="space-y-3 rounded-card border border-line bg-surface p-4 shadow-card"
      >
        <h2 id="invite-title" className="text-h2 font-bold">
          {t("family.inviteTitle")}
        </h2>
        <p className="text-small text-ink-secondary">{t("family.inviteText")}</p>
        {showInvite ? (
          <InviteCard />
        ) : (
          <Button variant="trust" icon={QrCode} onClick={() => setShowInvite(true)}>
            {t("family.invite")}
          </Button>
        )}
      </section>

      {/* Offline families must share the new key by hand, so the invite opens afterwards. */}
      <ChangeCode onDone={() => setShowInvite(!synced)} />

      {demo && (
        <div className="border-t border-line pt-6">
          <Button asChild variant="outline" icon={Plus}>
            <Link to="/onboarding">{t("family.setUpOwn")}</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
