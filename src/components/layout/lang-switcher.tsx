import { LANGS } from "@/lib/i18n";
import { useStore } from "@/features/family/store";
import { cn } from "@/lib/utils";

/**
 * Language pill "EN / ने / हि": three real buttons (48px each), the current one filled.
 * Each has the full language name as its accessible label.
 */
export function LangSwitcher() {
  const { lang, setLang, t } = useStore();
  return (
    <div
      role="group"
      aria-label={t("lang.label")}
      className="flex shrink-0 rounded-chip border-2 border-ink-secondary bg-surface p-1"
    >
      {LANGS.map((l) => {
        const active = l.code === lang;
        return (
          <button
            key={l.code}
            type="button"
            lang={l.code}
            aria-pressed={active}
            aria-label={l.label}
            onClick={() => setLang(l.code)}
            className={cn(
              "pressable flex min-h-12 min-w-12 items-center justify-center rounded-chip px-2 text-small font-semibold",
              active ? "bg-trust text-on-color" : "text-ink hover:bg-trust-tint",
            )}
          >
            {l.short}
          </button>
        );
      })}
    </div>
  );
}
