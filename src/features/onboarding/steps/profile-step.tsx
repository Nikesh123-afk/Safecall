import { Field } from "@/components/ui/field";
import { INPUT } from "@/components/ui/form-styles";
import { useStore } from "@/features/family/store";
import { ROLES, type Role } from "@/features/family/types";
import type { Onboarding } from "../use-onboarding";
import { NavButtons, StepForm, StepTitle } from "../components/step-parts";

/**
 * Step 2: who you are. Name and role are required; phone and place are optional and only
 * shown to your family (the phone number powers their "Call" button).
 */
export function ProfileStep({ w }: { w: Onboarding }) {
  const { t } = useStore();
  const { errors } = w;
  return (
    <StepForm onSubmit={w.submitProfile}>
      <StepTitle>{t("onboarding.s2title")}</StepTitle>
      <Field
        label={t("onboarding.nameLabel")}
        help={t("onboarding.nameHelp")}
        {...(errors["name"] ? { error: errors["name"] } : {})}
      >
        {(id, errId) => (
          <input
            id={id}
            value={w.name}
            onChange={(e) => w.setName(e.target.value)}
            placeholder={t("onboarding.namePh")}
            autoComplete="given-name"
            className={INPUT}
            aria-invalid={!!errors["name"]}
            aria-describedby={errId}
            maxLength={40}
          />
        )}
      </Field>
      <Field
        label={t("onboarding.roleLabel")}
        help={t("onboarding.roleHelp")}
        {...(errors["role"] ? { error: errors["role"] } : {})}
      >
        {(id, errId) => (
          <select
            id={id}
            value={w.role}
            onChange={(e) => w.setRole(e.target.value as Role)}
            className={INPUT}
            aria-invalid={!!errors["role"]}
            aria-describedby={errId}
          >
            <option value="">{t("onboarding.rolePh")}</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {t(`roles.${r}`)}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label={t("onboarding.phoneLabel")} help={t("onboarding.phoneHelp")}>
        {(id, d) => (
          <input
            id={id}
            aria-describedby={d}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={w.phone}
            placeholder={t("family.phonePh")}
            // Digits, "+" and spaces only: the number is dialled as typed.
            onChange={(e) => w.setPhone(e.target.value.replace(/[^\d+ ]/g, ""))}
            className={INPUT}
            maxLength={20}
          />
        )}
      </Field>
      <Field label={t("onboarding.placeLabel")}>
        {(id, d) => (
          <input
            id={id}
            aria-describedby={d}
            value={w.place}
            placeholder={t("family.placePh")}
            onChange={(e) => w.setPlace(e.target.value)}
            className={INPUT}
            maxLength={40}
          />
        )}
      </Field>
      <NavButtons onBack={() => w.setStep(1)} label={t("common.continue")} />
    </StepForm>
  );
}
