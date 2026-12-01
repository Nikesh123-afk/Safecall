import { Link } from "@tanstack/react-router";
import { PAGE, WIDE } from "@/components/layout/page-width";
import { useStore } from "@/features/family/store";
import { GITHUB_URL } from "@/lib/links";
import { cn } from "@/lib/utils";

const FOOTER_LINK =
  "inline-flex min-h-14 items-center rounded-button px-3 font-semibold text-trust underline underline-offset-4 hover:bg-trust-tint";

/** "Built in Nepal" with a flag image (Windows shows the 🇳🇵 emoji as the letters "NP"). */
function BuiltInNepal({ className = "" }: { className?: string }) {
  const { t } = useStore();
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      {t("landing.footerBuilt")}
      <img src="/nepal-flag.svg" alt="" width="14" height="18" className="shrink-0" />
    </span>
  );
}

/** Footer for public pages: built in Nepal, privacy line, about/help/report links. */
export function SiteFooter({ wide = false }: { wide?: boolean }) {
  const { t } = useStore();
  return (
    <footer className="mt-12 bg-surface">
      <div aria-hidden="true" className="dhaka-band" />
      <div className={cn(wide ? WIDE : PAGE, "space-y-3 py-8 text-center")}>
        <p className="font-semibold">
          <BuiltInNepal />
        </p>
        <p className="text-small text-ink-secondary">{t("landing.footerPrivacy")}</p>
        <ul className="flex flex-wrap justify-center gap-3">
          <li>
            <Link to="/about" className={FOOTER_LINK}>
              {t("landing.about")}
            </Link>
          </li>
          <li>
            <Link to="/about" hash="privacy" className={FOOTER_LINK}>
              {t("landing.privacy")}
            </Link>
          </li>
          <li>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className={FOOTER_LINK}>
              {t("landing.github")}
            </a>
          </li>
          <li>
            <Link to="/help" className={FOOTER_LINK}>
              {t("help.title")}
            </Link>
          </li>
          <li>
            <Link to="/report" className={FOOTER_LINK}>
              {t("landing.report")}
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}
