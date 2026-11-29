import { LANGS, type Lang } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export function LangSwitcher() {
  const { lang, setLang, t } = useStore();
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{t("lang.label")}</span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3 hidden text-lg min-[360px]:inline"
      >
        🌐
      </span>
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value as Lang)}
        className="h-14 min-w-14 appearance-none rounded-3xl border-2 border-input bg-card px-3 text-base min-[360px]:pl-9 font-semibold text-foreground"
      >
        {LANGS.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>
    </label>
  );
}
