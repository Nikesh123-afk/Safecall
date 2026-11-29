import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useId, useState, type ReactNode } from "react";
import { TopBar, btnClass, Card } from "@/components/eg/Shell";
import { Confetti, InviteCard, ProgressDots } from "@/components/eg/Bits";
import { LogoMark } from "@/components/eg/Logo";
import { ROLES, useStore, type Role } from "@/lib/store";
import { inviteCodeFor, isValidSeed } from "@/lib/safeword";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/onboarding")({
  head: () =>
    pageHead(
      "Set up your family",
      "Create or join your SafeCall family circle and set up your private vault questions.",
    ),
  component: Onboarding,
});

const inputCls =
  "min-h-14 w-full rounded-2xl border-2 border-input bg-card px-4 text-lg text-foreground placeholder:text-muted-foreground";

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: (id: string, errId: string) => ReactNode;
}) {
  const id = useId();
  const errId = `${id}-err`;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-lg font-bold">
        {label}
      </label>
      {children(id, errId)}
      {error && (
        <p id={errId} role="alert" className="font-semibold text-primary">
          ⚠️ {error}
        </p>
      )}
    </div>
  );
}

function Onboarding() {
  const { t, newSeed, newId, setup } = useStore();
  const [step, setStep] = useState(1);
  const [mode, setMode] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [seed, setSeed] = useState("");
  const [familyName, setFamilyName] = useState("");
  const [joinKey, setJoinKey] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [qa, setQa] = useState([
    { q: "", a: "" },
    { q: "", a: "" },
    { q: "", a: "" },
  ]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const j = p.get("join");
    if (j) {
      setMode("join");
      setJoinKey(j.toUpperCase());
      setJoinCode(p.get("code") ?? "");
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    document.getElementById("step-title")?.focus();
  }, [step]);

  const s2 = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e["name"] = t("onboarding.nameErr");
    if (!role) e["role"] = t("onboarding.roleErr");
    setErrors(e);
    if (Object.keys(e).length) return;
    if (mode === "create" && !seed) setSeed(newSeed());
    setStep(3);
  };
  const s3 = () => {
    if (mode === "join") {
      const k = joinKey.trim().toUpperCase();
      if (!isValidSeed(k)) return setErrors({ key: t("onboarding.keyErr") });
      if (inviteCodeFor(k) !== joinCode.trim()) return setErrors({ code: t("onboarding.codeErr") });
    }
    setErrors({});
    setStep(4);
  };
  const s4 = async () => {
    if (qa.some((x) => !x.q.trim() || !x.a.trim())) return setErrors({ qa: t("onboarding.qaErr") });
    setErrors({});
    setSaving(true);
    try {
      await setup({
        name: name.trim(),
        role: role as Role,
        seed: mode === "join" ? joinKey.trim().toUpperCase() : seed,
        familyName: familyName.trim(),
        vault: qa.map((x) => ({ id: newId(), q: x.q.trim(), a: x.a.trim() })),
      });
      setStep(5);
    } catch {
      setErrors({ qa: t("common.error") });
    } finally {
      setSaving(false);
    }
  };

  const title = (txt: string) => (
    <h1
      id="step-title"
      tabIndex={-1}
      className="text-[1.75rem] font-black leading-tight outline-hidden"
    >
      {txt}
    </h1>
  );

  return (
    <div className="min-h-screen">
      <TopBar />
      <main id="main" className="mx-auto max-w-xl space-y-5 px-4 py-6">
        <ProgressDots step={step} total={5} />

        {step === 1 && (
          <div className="space-y-5 text-center">
            <LogoMark className="animate-eg-pop mx-auto h-28 w-28" />
            {title(t("onboarding.s1title"))}
            <p className="text-lg">{t("onboarding.s1text")}</p>
            <div className="grid gap-3">
              <button
                type="button"
                className={btnClass("primary")}
                onClick={() => {
                  setMode("create");
                  setStep(2);
                }}
              >
                {t("onboarding.startNew")}
              </button>
              <button
                type="button"
                className={btnClass("outline")}
                onClick={() => {
                  setMode("join");
                  setStep(2);
                }}
              >
                {t("onboarding.joinExisting")}
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              s2();
            }}
            noValidate
          >
            {title(t("onboarding.s2title"))}
            <Field
              label={t("onboarding.nameLabel")}
              {...(errors["name"] ? { error: errors["name"] } : {})}
            >
              {(id, errId) => (
                <input
                  id={id}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("onboarding.namePh")}
                  autoComplete="given-name"
                  className={inputCls}
                  aria-invalid={!!errors["name"]}
                  aria-describedby={errors["name"] ? errId : undefined}
                  maxLength={40}
                />
              )}
            </Field>
            <Field
              label={t("onboarding.roleLabel")}
              {...(errors["role"] ? { error: errors["role"] } : {})}
            >
              {(id, errId) => (
                <select
                  id={id}
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className={inputCls}
                  aria-invalid={!!errors["role"]}
                  aria-describedby={errors["role"] ? errId : undefined}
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
            <NavButtons onBack={() => setStep(1)} label={t("common.continue")} />
          </form>
        )}

        {step === 3 && mode === "create" && (
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              s3();
            }}
          >
            {title(t("onboarding.s3createTitle"))}
            <p className="text-lg">{t("onboarding.s3createText")}</p>
            <Card className="grid grid-cols-2 gap-3 text-center">
              <div>
                <p className="text-sm font-semibold text-muted-foreground">
                  {t("onboarding.familyKey")}
                </p>
                <p className="font-mono text-2xl font-black tracking-widest">{seed}</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-muted-foreground">
                  {t("onboarding.inviteCode")}
                </p>
                <p className="font-mono text-2xl font-black tracking-widest">
                  {inviteCodeFor(seed)}
                </p>
              </div>
            </Card>
            <Field label={t("onboarding.familyNameLabel")}>
              {(id) => (
                <input
                  id={id}
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                  placeholder={t("onboarding.familyNamePh")}
                  className={inputCls}
                  maxLength={40}
                />
              )}
            </Field>
            <NavButtons onBack={() => setStep(2)} label={t("common.continue")} />
          </form>
        )}

        {step === 3 && mode === "join" && (
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              s3();
            }}
            noValidate
          >
            {title(t("onboarding.s3joinTitle"))}
            <p className="text-lg">{t("onboarding.s3joinText")}</p>
            <Field
              label={t("onboarding.keyLabel")}
              {...(errors["key"] ? { error: errors["key"] } : {})}
            >
              {(id, errId) => (
                <input
                  id={id}
                  value={joinKey}
                  onChange={(e) => setJoinKey(e.target.value.toUpperCase())}
                  maxLength={8}
                  autoCapitalize="characters"
                  autoComplete="off"
                  className={`${inputCls} font-mono tracking-widest`}
                  aria-invalid={!!errors["key"]}
                  aria-describedby={errors["key"] ? errId : undefined}
                />
              )}
            </Field>
            <Field
              label={t("onboarding.codeLabel")}
              {...(errors["code"] ? { error: errors["code"] } : {})}
            >
              {(id, errId) => (
                <input
                  id={id}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, ""))}
                  maxLength={6}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  className={`${inputCls} font-mono tracking-widest`}
                  aria-invalid={!!errors["code"]}
                  aria-describedby={errors["code"] ? errId : undefined}
                />
              )}
            </Field>
            <NavButtons onBack={() => setStep(2)} label={t("common.continue")} />
          </form>
        )}

        {step === 4 && (
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              void s4();
            }}
            noValidate
          >
            {title(t("onboarding.s4title"))}
            <p className="text-lg">{t("onboarding.s4text")}</p>
            {qa.map((x, i) => (
              <Card key={i} className="space-y-3">
                <Field label={t("onboarding.q", { n: i + 1 })}>
                  {(id) => (
                    <input
                      id={id}
                      value={x.q}
                      onChange={(e) =>
                        setQa(qa.map((y, j) => (j === i ? { ...y, q: e.target.value } : y)))
                      }
                      placeholder={t(`onboarding.q${i + 1}ph`)}
                      className={inputCls}
                      maxLength={120}
                    />
                  )}
                </Field>
                <Field label={t("onboarding.a", { n: i + 1 })}>
                  {(id) => (
                    <input
                      id={id}
                      value={x.a}
                      onChange={(e) =>
                        setQa(qa.map((y, j) => (j === i ? { ...y, a: e.target.value } : y)))
                      }
                      placeholder={t("onboarding.aph")}
                      className={inputCls}
                      maxLength={80}
                      autoComplete="off"
                    />
                  )}
                </Field>
              </Card>
            ))}
            {errors["qa"] && (
              <p role="alert" className="font-semibold text-primary">
                ⚠️ {errors["qa"]}
              </p>
            )}
            <NavButtons
              onBack={() => setStep(3)}
              label={saving ? t("common.saving") : `🔒 ${t("onboarding.saveVault")}`}
              disabled={saving}
            />
          </form>
        )}

        {step === 5 && (
          <div className="space-y-5 text-center">
            <Confetti />
            <div aria-hidden="true" className="animate-eg-pop text-7xl">
              🛡️
            </div>
            {title(t("onboarding.s5title"))}
            <p className="text-lg">{t("onboarding.s5text")}</p>
            <InviteCard />
            <Link to="/home" className={btnClass("primary")}>
              {t("common.goHome")}
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}

function NavButtons({
  onBack,
  label,
  disabled,
}: {
  onBack: () => void;
  label: string;
  disabled?: boolean;
}) {
  const { t } = useStore();
  return (
    <div className="grid gap-3 pt-2">
      <button type="submit" className={btnClass("primary")} disabled={disabled}>
        {label}
      </button>
      <button type="button" className={btnClass("muted")} onClick={onBack} disabled={disabled}>
        ← {t("common.back")}
      </button>
    </div>
  );
}
