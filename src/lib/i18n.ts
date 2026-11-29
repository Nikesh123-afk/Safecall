import en from "@/locales/en.json";
import ne from "@/locales/ne.json";
import hi from "@/locales/hi.json";

export type Lang = "en" | "ne" | "hi";
/** label: the language's own name; short: what the header pill shows (EN / ने / हि). */
export const LANGS: { code: Lang; label: string; short: string }[] = [
  { code: "en", label: "English", short: "EN" },
  { code: "ne", label: "नेपाली", short: "ने" },
  { code: "hi", label: "हिन्दी", short: "हि" },
];
const DICTS: Record<Lang, unknown> = { en, ne, hi };

function lookup(dict: unknown, key: string): unknown {
  let cur: unknown = dict;
  for (const part of key.split(".")) {
    if (cur && typeof cur === "object") cur = (cur as Record<string, unknown>)[part];
    else return undefined;
  }
  return cur;
}

export function translate(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  const v = lookup(DICTS[lang], key) ?? lookup(en, key);
  let s = typeof v === "string" ? v : key;
  if (vars) for (const [k, val] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(val));
  return s;
}

export function translateList(lang: Lang, key: string): string[] {
  const v = lookup(DICTS[lang], key) ?? lookup(en, key);
  return Array.isArray(v) ? v.map(String) : [];
}

export function timeAgo(lang: Lang, ts: number | null, now: number): string {
  if (ts === null) return translate(lang, "time.never");
  const min = Math.max(0, Math.floor((now - ts) / 60000));
  if (min < 2) return translate(lang, "time.justNow");
  if (min < 60) return translate(lang, "time.minutes", { n: min });
  const h = Math.floor(min / 60);
  if (h < 48) return translate(lang, "time.hours", { n: h });
  return translate(lang, "time.days", { n: Math.floor(h / 24) });
}

/*
 * Dates and times in the user's language. Browsers (Chrome on Android included) ship no Nepali
 * date data and silently fall back to English, so Nepali is formatted here by hand:
 * Nepali day and month names, Devanagari digits, and the time of day said the way people say it
 * ("बिहान ५:४५" = morning 5:45). English and Hindi use the browser's own formatting.
 */
const INTL: Record<Lang, string> = { en: "en-IN", ne: "ne-NP", hi: "hi-IN" };
const NE_DIGITS = "०१२३४५६७८९";
const NE_DAYS = ["आइतबार", "सोमबार", "मंगलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार"];
const NE_MONTHS = [
  "जनवरी",
  "फेब्रुअरी",
  "मार्च",
  "अप्रिल",
  "मे",
  "जुन",
  "जुलाई",
  "अगस्ट",
  "सेप्टेम्बर",
  "अक्टोबर",
  "नोभेम्बर",
  "डिसेम्बर",
];
const neNum = (n: number | string) => String(n).replace(/\d/g, (d) => NE_DIGITS[Number(d)] ?? d);

/** e.g. "Sunday, 29 November" / "आइतबार, २९ नोभेम्बर" / "रविवार, 29 नवंबर". */
export function formatDay(lang: Lang, d: Date): string {
  if (lang === "ne")
    return `${NE_DAYS[d.getDay()]}, ${neNum(d.getDate())} ${NE_MONTHS[d.getMonth()]}`;
  return d.toLocaleDateString(INTL[lang], { weekday: "long", day: "numeric", month: "long" });
}

/** e.g. "5:45 am" / "बिहान ५:४५" / "5:45 am". */
export function formatTime(lang: Lang, d: Date): string {
  if (lang === "ne") {
    const h = d.getHours();
    const part =
      h >= 4 && h < 12
        ? "बिहान"
        : h >= 12 && h < 17
          ? "दिउँसो"
          : h >= 17 && h < 20
            ? "बेलुका"
            : "राति";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${part} ${neNum(h12)}:${neNum(String(d.getMinutes()).padStart(2, "0"))}`;
  }
  return d.toLocaleTimeString(INTL[lang], { hour: "numeric", minute: "2-digit" });
}
