import type { CSSProperties } from "react";
import { AlertTriangle } from "lucide-react";
import { useStore } from "@/features/family/store";
import { useSafeword } from "@/features/security/use-safeword";
import { SecretReveal } from "./secret-reveal";

/**
 * Today's family word: a white card with the word (hidden until tapped) and the Show button
 * beside it, the one rule in amber (never say it first), and when the word changes.
 */
export function SafewordCard() {
  const { t } = useStore();
  const { word, changeTime } = useSafeword();
  return (
    <section
      className="space-y-3 rounded-card border border-line bg-surface p-4 shadow-card"
      aria-label={t("home.wordLabel")}
    >
      <SecretReveal
        label={t("home.wordLabel")}
        style={{ "--chars": word.length } as CSSProperties}
        secret={word}
        secretLang="en"
        showLabel={t("panic.showWord")}
        hideLabel={t("panic.hideWord")}
        hiddenLabel={t("panic.hidden")}
        secretClassName="text-safeword-fit font-bold tracking-safeword text-trust"
        testId="safeword"
      />
      <p className="flex items-start gap-2 text-small font-semibold text-caution">
        <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        {t("panic.neverSay")}
      </p>
      <p className="text-small text-ink-secondary">{t("home.wordChanges", { time: changeTime })}</p>
    </section>
  );
}
