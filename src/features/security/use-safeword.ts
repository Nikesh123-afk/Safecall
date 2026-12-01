import { useMemo } from "react";
import { useStore } from "@/features/family/store";
import { formatTime } from "@/lib/i18n";
import { dayNumber, nextSafewordChange, safewordFor } from "./safeword";
import { dailyQuestionsFor } from "./daily-questions";

/**
 * The one place screens get today's safeword (Home card, Panic flow, Vault), all through
 * safewordFor. Re-computes on the store's 30s clock, so the word flips without a reload.
 * changeTime is when it next changes (00:00 UTC) in this phone's local time, e.g. "5:45 AM".
 */
export function useSafeword(): { word: string; changeTime: string } {
  const { data, now, lang } = useStore();
  return {
    word: data.circle ? safewordFor(data.circle.seed) : "",
    changeTime: formatTime(lang, nextSafewordChange(now)),
  };
}

/** Today's 5 SafeCall-made questions (translated) with their answers, same on every family phone. */
export function useDailyQuestions(): { id: string; q: string; a: string }[] {
  const { data, now, t } = useStore();
  const seed = data.circle?.seed;
  // Re-computed only when the day (or the family key) changes, not on every 30s tick.
  const day = dayNumber(now);
  const list = useMemo(() => (seed ? dailyQuestionsFor(seed, day) : []), [seed, day]);
  return list.map((d) => ({ id: d.id, q: t(`daily.q.${d.topic}`), a: d.answer }));
}
