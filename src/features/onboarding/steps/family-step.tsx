import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { INPUT } from "@/components/ui/form-styles";
import { useStore } from "@/features/family/store";
import { syncEnabled } from "@/features/family/sync";
import { formatSeed, inviteCodeFor, normalizeSeed } from "@/features/security/safeword";
import type { Onboarding } from "../use-onboarding";
import { NavButtons, StepForm, StepTitle } from "../components/step-parts";

/**
 * Step 3: the family itself. Which screen shows depends on two things: starting a new family
 * or joining one, and whether family sync (Supabase) is set up on this deployment.
 */
export function FamilyStep({ w }: { w: Onboarding }) {
  if (w.mode === "create") return <CreateFamily w={w} />;
  return syncEnabled ? <JoinWithInvite w={w} /> : <JoinWithKey w={w} />;
}

/**
 * New family: give it a name. Without sync, this is also where the family key and its check
 * code are shown, because other phones will need them to join.
 */
function CreateFamily({ w }: { w: Onboarding }) {
  const { t } = useStore();
  return (
    <StepForm onSubmit={() => void w.submitFamily()}>
      <StepTitle>{t("onboarding.s3createTitle")}</StepTitle>
      {syncEnabled ? (
        <p>{t("onboarding.s3createSynced")}</p>
      ) : (
        <>
          <p>{t("onboarding.s3createText")}</p>
          <Card className="space-y-3 text-center">
            <div>
              <p className="text-small font-semibold text-ink-secondary">
                {t("onboarding.familyKey")}
              </p>
              <p lang="en" className="font-mono text-h2 font-bold break-all text-trust">
                {formatSeed(w.seed)}
              </p>
            </div>
            <div>
              <p className="text-small font-semibold text-ink-secondary">
                {t("onboarding.inviteCode")}
              </p>
              <p lang="en" className="font-mono text-h2 font-bold text-trust">
                {inviteCodeFor(w.seed)}
              </p>
            </div>
          </Card>
        </>
      )}
      <Field label={t("onboarding.familyNameLabel")} help={t("onboarding.familyNameHelp")}>
        {(id, d) => (
          <input
            id={id}
            aria-describedby={d}
            value={w.familyName}
            onChange={(e) => w.setFamilyName(e.target.value)}
            placeholder={t("onboarding.familyNamePh")}
            className={INPUT}
            maxLength={40}
          />
        )}
      </Field>
      <NavButtons onBack={() => w.setStep(2)} label={t("common.continue")} />
    </StepForm>
  );
}

/** Join a synced family with the 12-character invite code (works once, for 10 minutes). */
function JoinWithInvite({ w }: { w: Onboarding }) {
  const { t } = useStore();
  const { errors } = w;
  return (
    <StepForm onSubmit={() => void w.submitFamily()}>
      <StepTitle>{t("onboarding.s3joinTitle")}</StepTitle>
      <p>{t("onboarding.s3joinSyncText")}</p>
      <Field
        label={t("onboarding.inviteLabel")}
        help={t("onboarding.inviteHelp")}
        {...(errors["invite"] ? { error: errors["invite"] } : {})}
      >
        {(id, errId) => (
          <input
            id={id}
            // Shown in groups of 4 ("ABCD-EFGH-JKMN"), stored without dashes.
            value={formatSeed(w.invite)}
            onChange={(e) => w.setInvite(normalizeSeed(e.target.value).slice(0, 12))}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            className={`${INPUT} font-mono`}
            aria-invalid={!!errors["invite"]}
            aria-describedby={errId}
          />
        )}
      </Field>
      <NavButtons
        onBack={() => w.setStep(2)}
        label={t("common.continue")}
        loading={w.joining || w.saving}
      />
    </StepForm>
  );
}

/** Join an offline family: the family key plus its 6-digit check code, typed by hand. */
function JoinWithKey({ w }: { w: Onboarding }) {
  const { t } = useStore();
  const { errors } = w;
  return (
    <StepForm onSubmit={() => void w.submitFamily()}>
      <StepTitle>{t("onboarding.s3joinTitle")}</StepTitle>
      <p>{t("onboarding.s3joinText")}</p>
      <Field
        label={t("onboarding.keyLabel")}
        help={t("onboarding.keyHelp")}
        {...(errors["key"] ? { error: errors["key"] } : {})}
      >
        {(id, errId) => (
          <input
            id={id}
            value={w.joinKey}
            onChange={(e) => w.setJoinKey(e.target.value.toUpperCase())}
            maxLength={19}
            autoCapitalize="characters"
            autoComplete="off"
            className={`${INPUT} font-mono`}
            aria-invalid={!!errors["key"]}
            aria-describedby={errId}
          />
        )}
      </Field>
      <Field
        label={t("onboarding.codeLabel")}
        help={t("onboarding.codeHelp")}
        {...(errors["code"] ? { error: errors["code"] } : {})}
      >
        {(id, errId) => (
          <input
            id={id}
            value={w.joinCode}
            onChange={(e) => w.setJoinCode(e.target.value.replace(/\D/g, ""))}
            maxLength={6}
            inputMode="numeric"
            autoComplete="one-time-code"
            className={`${INPUT} font-mono`}
            aria-invalid={!!errors["code"]}
            aria-describedby={errId}
          />
        )}
      </Field>
      <NavButtons onBack={() => w.setStep(2)} label={t("common.continue")} />
    </StepForm>
  );
}
