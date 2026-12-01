import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useStore } from "@/features/family/store";
import { useDailyQuestions } from "@/features/security/use-safeword";

/** A question the caller can be asked: one of the family's own, or one of today's 5. */
export type PanicQuestion = { id: string; q: string; a: string; daily?: true };

/**
 * The safety check's state and rules. Three steps:
 *
 *   1 Word       Ask the caller for today's family word.
 *   2 Question   Ask one backup question, even if the word was right: a leaked word alone
 *                must never pass the check.
 *   3 Verdict    Likely a scam: hang up, call the real number, report.
 *
 * Passing step 2 leaves the flow for /safe-outcome. If the caller missed the word but
 * answered the question, that page asks for a call-back first (`partial`).
 */
export function usePanicFlow() {
  const { data } = useStore();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [wordOk, setWordOk] = useState(false);
  // "They asked ME for the word": a real family member never does, so it goes straight to scam.
  const [askedMe, setAskedMe] = useState(false);

  // The family's own questions first, then today's 5 from SafeCall. The own questions are the
  // stronger check (their answers live in people's heads, not on a phone that could be taken), so
  // the flow starts on a random one of those; "Ask a different question" moves to the next.
  const daily = useDailyQuestions();
  const pool: PanicQuestion[] = [
    ...data.vault,
    ...daily.map((d) => ({ ...d, daily: true as const })),
  ];
  const [qIndex, setQIndex] = useState(() =>
    Math.floor(Math.random() * Math.max(1, data.vault.length)),
  );
  const question = pool.length ? pool[qIndex % pool.length] : undefined;

  // Each step's heading takes focus, so a screen reader announces the new instruction.
  useEffect(() => {
    document.getElementById("panic-title")?.focus();
  }, [step]);

  /** Step 1 answered: did the caller say today's word? */
  const answerWord = (ok: boolean) => {
    setWordOk(ok);
    // No backup questions saved: the word is all we have.
    if (!data.vault.length && ok) {
      void navigate({ to: "/safe-outcome", search: { partial: true } });
      return;
    }
    setStep(2);
  };

  /** Step 1: the caller asked for the word instead of saying it. */
  const callerAskedForWord = () => {
    setAskedMe(true);
    setStep(3);
  };

  /** Step 2 answered. Right: "It's really them" (call back first if they missed the word). */
  const answerQuestion = (ok: boolean) => {
    if (!ok) return setStep(3);
    void navigate({ to: "/safe-outcome", search: wordOk ? {} : { partial: true } });
  };

  return {
    step,
    wordOk,
    askedMe,
    question,
    canSwitchQuestion: pool.length > 1,
    nextQuestion: () => setQIndex((i) => i + 1),
    answerWord,
    callerAskedForWord,
    answerQuestion,
  };
}

export type PanicFlow = ReturnType<typeof usePanicFlow>;
