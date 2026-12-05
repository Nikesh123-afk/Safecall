import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ChevronRight,
  Flag,
  Info,
  KeyRound,
  LifeBuoy,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { LangSwitcher } from "@/components/layout/lang-switcher";
import { PageHeader } from "@/components/ui/page-header";
import { ReminderSetting } from "@/features/family/components/reminder-setting";
import { useStore } from "@/features/family/store";
import { syncEnabled } from "@/features/family/sync";
import { usePageTitle } from "@/hooks/use-page-title";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/more")({
  head: () => pageHead("More", "Your family word and questions, help, language and settings."),
  component: () => (
    <AppShell>
      <MoreScreen />
    </AppShell>
  ),
});

type Row = {
  to: "/vault" | "/report" | "/help" | "/about" | "/account";
  label: string;
  Icon: LucideIcon;
};

/**
 * /more: the fourth tab. Everything that is not Home, Family or Learn lives here, one tap away:
 * the vault (today's and tomorrow's word, private questions), reporting, help, about, the
 * language, the daily check-in reminder and, with sync on, the optional account.
 */
function MoreScreen() {
  const { t } = useStore();
  usePageTitle(t("more.title"));
  const rows: Row[] = [
    { to: "/vault", label: t("more.vault"), Icon: KeyRound },
    { to: "/report", label: t("more.report"), Icon: Flag },
    { to: "/help", label: t("more.help"), Icon: LifeBuoy },
    { to: "/about", label: t("more.about"), Icon: Info },
    ...(syncEnabled
      ? [{ to: "/account" as const, label: t("account.title"), Icon: UserCheck }]
      : []),
  ];
  return (
    <div className="space-y-6">
      <PageHeader title={t("more.title")} desc={t("more.desc")} />
      <ul className="divide-y divide-line rounded-card border border-line bg-surface shadow-card">
        {rows.map(({ to, label, Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="pressable flex min-h-16 items-center gap-3 px-4 font-semibold hover:bg-trust-tint"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-chip bg-trust-tint text-trust">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">{label}</span>
              <ChevronRight className="size-5 shrink-0 text-ink-secondary" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <section aria-labelledby="lang-title" className="space-y-3">
        <h2 id="lang-title" className="text-h2 font-bold">
          {t("more.language")}
        </h2>
        <LangSwitcher />
      </section>
      <ReminderSetting />
    </div>
  );
}
