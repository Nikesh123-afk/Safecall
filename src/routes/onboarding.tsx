import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useId, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Home,
  Lightbulb,
  Lock,
  Plus,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import {
  Card,
  HELP,
  INPUT,
  LABEL,
  Message,
  PAGE,
  TopBar,
  usePageTitle,
} from "@/components/eg/Shell";
import { Button } from "@/components/eg/Button";
import { cn } from "@/lib/utils";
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

const inputCls = INPUT;

/** Label above (never placeholder-only), the input, helper text below, then any error. */
function Field({
  label,
  help,
  error,
  children,
}: {
  label: string;
  help?: string;
  error?: string;
  children: (id: string, describedBy: string | undefined) => ReactNode;
}) {
  const id = useId();
  const helpId = `${id}-help`;
  const errId = `${id}-err`;
  const describedBy = [help && helpId, error && errId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      {children(id, describedBy)}
      {help && (
        <p id={helpId} className={HELP}>
          {help}
        </p>
      )}
      {error && (
        <Message tone="danger" id={errId}>
          {error}
        </Message>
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

  const missing = errors["qa"] === t("onboarding.qaErr");
  usePageTitle(t("titles.onboarding"));

  const title = (txt: string) => (
    <h1 id="step-title" tabIndex={-1} className="text-h1 font-bold outline-hidden">
      {txt}
    </h1>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <TopBar />
      <main id="main" className={cn(PAGE, "animate-eg-fade-in space-y-6 py-6")}>
        <ProgressDots step={step} total={5} />

        {step === 1 && (
          <div className="space-y-6 text-center">
            <LogoMark className="animate-eg-pop mx-auto size-28" />
            {title(t("onboarding.s1title"))}
            <p>{t("onboarding.s1text")}</p>
            <div className="grid gap-3">
              <Button
                variant="trust"
                icon={Plus}
                onClick={() => {
                  setMode("create");
                  setStep(2);
                }}
              >
                {t("onboarding.startNew")}
              </Button>
              <Button
                variant="secondary"
                icon={Users}
                onClick={() => {
                  setMode("join");
                  setStep(2);
                }}
              >
                {t("onboarding.joinExisting")}
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <form
            className="space-y-6"
            onSubmit={(e) => {
              e.preventDefault();
              s2();
            }}
            noValidate
          >
            {title(t("onboarding.s2title"))}
            <Field
              label={t("onboarding.nameLabel")}
              help={t("onboarding.nameHelp")}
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
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className={inputCls}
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
            <NavButtons onBack={() => setStep(1)} label={t("common.continue")} />
          </form>
        )}

        {step === 3 && mode === "create" && (
          <form
            className="space-y-6"
            onSubmit={(e) => {
              e.preventDefault();
              s3();
            }}
          >
            {title(t("onboarding.s3createTitle"))}
            <p>{t("onboarding.s3createText")}</p>
            <Card className="grid grid-cols-2 gap-3 text-center">
              <div>
                <p className="text-small font-semibold text-ink-secondary">
                  {t("onboarding.familyKey")}
                </p>
                <p className="font-mono text-h2 font-bold text-trust">{seed}</p>
              </div>
              <div>
                <p className="text-small font-semibold text-ink-secondary">
                  {t("onboarding.inviteCode")}
                </p>
                <p className="font-mono text-h2 font-bold text-trust">{inviteCodeFor(seed)}</p>
              </div>
            </Card>
            <Field label={t("onboarding.familyNameLabel")} help={t("onboarding.familyNameHelp")}>
              {(id, d) => (
                <input
                  id={id}
                  aria-describedby={d}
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
            className="space-y-6"
            onSubmit={(e) => {
              e.preventDefault();
              s3();
            }}
            noValidate
          >
            {title(t("onboarding.s3joinTitle"))}
            <p>{t("onboarding.s3joinText")}</p>
            <Field
              label={t("onboarding.keyLabel")}
              help={t("onboarding.keyHelp")}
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
                  className={`${inputCls} font-mono`}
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
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, ""))}
                  maxLength={6}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  className={`${inputCls} font-mono`}
                  aria-invalid={!!errors["code"]}
                  aria-describedby={errId}
                />
              )}
            </Field>
            <NavButtons onBack={() => setStep(2)} label={t("common.continue")} />
          </form>
        )}

        {step === 4 && (
          <form
            className="space-y-6"
            onSubmit={(e) => {
              e.preventDefault();
              void s4();
            }}
            noValidate
          >
            {title(t("onboarding.s4title"))}
            <p>{t("onboarding.s4text")}</p>
            <div className="space-y-2 rounded-card border-2 border-trust bg-trust-tint p-4">
              <p className="flex items-center gap-2 font-bold">
                <Lightbulb className="shrink-0 text-trust" aria-hidden="true" />
                {t("onboarding.tipTitle")}
              </p>
              <p className="flex gap-2">
                <CheckCircle2 className="shrink-0 text-safe" aria-hidden="true" />
                <span>{t("onboarding.tipGood")}</span>
              </p>
              <p className="flex gap-2">
                <XCircle className="shrink-0 text-danger" aria-hidden="true" />
                <span>{t("onboarding.tipBad")}</span>
              </p>
            </div>
            {qa.map((x, i) => (
              <Card key={i} className="space-y-4">
                <Field
                  label={t("onboarding.q", { n: i + 1 })}
                  help={t("onboarding.qHelp")}
                  {...(missing && !x.q.trim() ? { error: t("onboarding.qMissing") } : {})}
                >
                  {(id, d) => (
                    <input
                      id={id}
                      aria-describedby={d}
                      aria-invalid={missing && !x.q.trim()}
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
                <Field
                  label={t("onboarding.a", { n: i + 1 })}
                  help={t("onboarding.aHelp")}
                  {...(missing && !x.a.trim() ? { error: t("onboarding.aMissing") } : {})}
                >
                  {(id, d) => (
                    <input
                      id={id}
                      aria-describedby={d}
                      aria-invalid={missing && !x.a.trim()}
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
            {errors["qa"] && !missing && <Message tone="danger">{errors["qa"]}</Message>}
            <NavButtons
              onBack={() => setStep(3)}
              label={t("onboarding.saveVault")}
              icon={Lock}
              loading={saving}
            />
          </form>
        )}

        {step === 5 && (
          <div className="space-y-6 text-center">
            <Confetti />
            <span className="mx-auto flex size-20 items-center justify-center rounded-chip bg-safe-tint">
              <ShieldCheck className="size-10 text-safe" aria-hidden="true" />
            </span>
            {title(t("onboarding.s5title"))}
            <p>{t("onboarding.s5text")}</p>
            <InviteCard />
            <Button asChild variant="trust" icon={Home}>
              <Link to="/home">{t("common.goHome")}</Link>
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}

function NavButtons({
  onBack,
  label,
  icon = ArrowRight,
  loading = false,
}: {
  onBack: () => void;
  label: string;
  icon?: typeof ArrowRight;
  loading?: boolean;
}) {
  const { t } = useStore();
  return (
    <div className="grid gap-3 pt-2">
      <Button type="submit" variant="trust" icon={icon} loading={loading}>
        {label}
      </Button>
      <Button variant="ghost" icon={ArrowLeft} onClick={onBack} disabled={loading}>
        {t("common.back")}
      </Button>
    </div>
  );
}
