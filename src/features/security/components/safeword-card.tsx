import { Lock } from "lucide-react";
import { useStore } from "@/features/family/store";
import { useSafeword } from "@/features/security/use-safeword";
import { formatDay } from "@/lib/i18n";
import { SecretReveal } from "./secret-reveal";

/** Today's family word: trust tint, small label, the word at 32px, when it changes, hide toggle. */
export function SafewordCard() {
  const { t, lang, now } = useStore();
  const { word, changeTime } = useSafeword();
  return (
    <section
      className="rounded-card border-2 border-trust bg-trust-tint p-4"
      aria-label={t("home.wordLabel")}
    >
      <div className="flex items-center gap-2">
        <Lock className="size-5 shrink-0 text-trust" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-small">
          <span className="font-semibold">{t("home.wordLabel")}</span>
          <span className="block text-ink">{formatDay(lang, new Date(now))}</span>
        </p>
      </div>
      <SecretReveal
        className="mt-2"
        secret={word}
        secretLang="en"
        showLabel={t("panic.showWord")}
        hideLabel={t("panic.hideWord")}
        hiddenLabel={t("panic.hidden")}
        caution={t("reveal.caution")}
        secretClassName="font-display text-display font-bold tracking-safeword break-all text-trust"
        testId="safeword"
      />
      <p className="mt-1 text-small text-ink">{t("home.wordChanges", { time: changeTime })}</p>
    </section>
  );
}
