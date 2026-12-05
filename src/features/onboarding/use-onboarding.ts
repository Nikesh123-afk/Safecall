import { useEffect, useState } from "react";
import { scrollAppToTop } from "@/lib/device";
import { useStore, type JoinResult } from "@/features/family/store";
import type { Role, VaultItem } from "@/features/family/types";
import { syncEnabled } from "@/features/family/sync";
import { saveErrorKey } from "@/features/security/vault-crypto";
import { inviteCodeFor, isValidSeed, normalizeSeed } from "@/features/security/safeword";

/**
 * The 5-step setup wizard's state and rules. Screens only draw; every check and every move
 * between steps happens here.
 *
 *   1 Welcome      start a new family, or join one
 *   2 Profile      your name, role, phone and place
 *   3 Family       new: name the family (and, offline, see the key)
 *                  join, synced: type the 12-character invite code
 *                  join, offline: type the family key and its 6-digit check code
 *   4 Questions    3 private questions (skipped when the joined family already has them)
 *   5 Done         the one safety rule, and an invite for the next family member
 *
 * Links can pre-fill step 3: `?invite=CODE` (synced) or `?join=KEY&code=123456` (offline).
 */
export function useOnboarding() {
  const { t, newSeed, newId, setup, joinRemote } = useStore();
  const [step, setStep] = useState(1);
  const [mode, setMode] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [seed, setSeed] = useState("");
  const [familyName, setFamilyName] = useState("");
  const [joinKey, setJoinKey] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [phone, setPhone] = useState("");
  const [place, setPlace] = useState("");
  const [invite, setInvite] = useState("");
  const [joined, setJoined] = useState<Extract<JoinResult, { ok: true }> | null>(null);
  const [joining, setJoining] = useState(false);
  const [qa, setQa] = useState([
    { q: "", a: "" },
    { q: "", a: "" },
    { q: "", a: "" },
  ]);
  // Field name → translated error message, shown under that field.
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // An invite link opens the wizard in "join" mode with the code already filled in.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const inv = p.get("invite");
    if (inv) {
      setMode("join");
      setInvite(normalizeSeed(inv).slice(0, 12));
    }
    const j = p.get("join");
    if (j) {
      setMode("join");
      setJoinKey(j.toUpperCase());
      setJoinCode(p.get("code") ?? "");
    }
  }, []);

  // Each new step starts at the top, with focus on its title for screen readers.
  useEffect(() => {
    scrollAppToTop();
    document.getElementById("step-title")?.focus();
  }, [step]);

  const start = (m: "create" | "join") => {
    setMode(m);
    setStep(2);
  };

  /** Step 2 → 3: name and role are required. A new family gets its key here. */
  const submitProfile = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e["name"] = t("onboarding.nameErr");
    if (!role) e["role"] = t("onboarding.roleErr");
    setErrors(e);
    if (Object.keys(e).length) return;
    if (mode === "create" && !seed) setSeed(newSeed());
    setStep(3);
  };

  /** Save everything and go to step 5. `errKey` is the field that shows a failure. */
  const finish = async (
    vault: VaultItem[],
    j: Extract<JoinResult, { ok: true }> | null,
    errKey: string,
  ) => {
    setErrors({});
    setSaving(true);
    try {
      await setup({
        name: name.trim(),
        role: role as Role,
        ...(phone.trim() ? { phone: phone.replace(/\s/g, "") } : {}),
        ...(place.trim() ? { place: place.trim() } : {}),
        seed: j ? j.seed : mode === "join" ? normalizeSeed(joinKey) : seed,
        familyName: familyName.trim(),
        vault,
        ...(j ? { joined: j } : {}),
      });
      setStep(5);
    } catch {
      setErrors({
        [errKey]: t(saveErrorKey(syncEnabled ? "onboarding.needsInternet" : "common.error")),
      });
    } finally {
      setSaving(false);
    }
  };

  /** Step 3 → 4: check the invite code, or the family key and its check code. */
  const submitFamily = async () => {
    if (mode === "join" && syncEnabled) {
      // Synced family: the invite code fetches the family key from the server, once.
      const code = normalizeSeed(invite);
      if (code.length !== 12) return setErrors({ invite: t("onboarding.joinInvalid") });
      setErrors({});
      setJoining(true);
      const r = await joinRemote(code).finally(() => setJoining(false));
      if (!r.ok) {
        const key =
          r.error === "rate_limited"
            ? "onboarding.joinRate"
            : r.error === "network"
              ? "onboarding.needsInternet"
              : "onboarding.joinInvalid";
        return setErrors({ invite: t(key) });
      }
      setJoined(r);
      // The family already agreed its questions: they are on this phone now, so skip step 4.
      if (r.data?.vault.length) return finish(r.data.vault, r, "invite");
      setStep(4);
      return;
    }
    if (mode === "join") {
      // Offline family: the 6-digit code catches a mistyped key before it is saved.
      const k = normalizeSeed(joinKey);
      if (!isValidSeed(k)) return setErrors({ key: t("onboarding.keyErr") });
      if (inviteCodeFor(k) !== joinCode.trim()) return setErrors({ code: t("onboarding.codeErr") });
    }
    setErrors({});
    setStep(4);
  };

  /** Step 4 → 5: all 3 questions and answers are required. */
  const submitQuestions = async () => {
    if (qa.some((x) => !x.q.trim() || !x.a.trim())) return setErrors({ qa: t("onboarding.qaErr") });
    await finish(
      qa.map((x) => ({ id: newId(), q: x.q.trim(), a: x.a.trim() })),
      joined,
      "qa",
    );
  };

  /** Change one question or answer (index 0–2). */
  const editQa = (i: number, field: "q" | "a", value: string) =>
    setQa(qa.map((y, j) => (j === i ? { ...y, [field]: value } : y)));

  return {
    step,
    setStep,
    mode,
    start,
    name,
    setName,
    role,
    setRole,
    phone,
    setPhone,
    place,
    setPlace,
    seed,
    familyName,
    setFamilyName,
    invite,
    setInvite,
    joinKey,
    setJoinKey,
    joinCode,
    setJoinCode,
    joined,
    joining,
    qa,
    editQa,
    errors,
    saving,
    submitProfile,
    submitFamily,
    submitQuestions,
  };
}

export type Onboarding = ReturnType<typeof useOnboarding>;
