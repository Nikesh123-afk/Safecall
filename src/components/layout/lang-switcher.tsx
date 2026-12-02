import { LANGS } from "@/lib/i18n";
import { useStore } from "@/features/family/store";
import { cn } from "@/lib/utils";

/**
 * Language pill "EN / ने / हि": three real buttons (48px each), the current one filled.
 * `dark`: for the navy header on Home.
 * Each has the full language name as its accessible label.
 */
export function LangSwitcher({ dark = false }: { dark?: boolean }) {
  const { lang, setLang, t } = useStore();
  return (
    <div
      role="group"
      aria-label={t("lang.label")}
      className={cn(
        "flex shrink-0 rounded-chip p-1",
        dark
          ? "border border-on-color/20 bg-on-color/10"
          : "border-2 border-ink-secondary bg-surface",
      )}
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
              active
                ? dark
                  ? "bg-on-color text-night"
                  : "bg-trust text-on-color"
                : dark
                  ? "text-on-color hover:bg-on-color/15"
                  : "text-ink hover:bg-trust-tint",
            )}
          >
            {l.short}
          </button>
        );
      })}
    </div>
  );
}
