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
