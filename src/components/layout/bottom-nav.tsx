import { Link } from "@tanstack/react-router";
import { BookOpen, Home, KeyRound, Users } from "lucide-react";
import { useStore } from "@/features/family/store";

/** 4 tabs, icon + label always visible, 64px tall, active = trust colour + bold label + a short bar. */
export function BottomNav() {
  const { t } = useStore();
  const items = [
    { to: "/home" as const, label: t("nav.home"), Icon: Home },
    { to: "/vault" as const, label: t("nav.vault"), Icon: KeyRound },
    { to: "/family" as const, label: t("nav.family"), Icon: Users },
    { to: "/learn" as const, label: t("nav.learn"), Icon: BookOpen },
  ];
  return (
    <nav
      aria-label={t("nav.main")}
      className="pb-safe fixed inset-x-0 bottom-0 z-20 lg:mx-auto lg:max-w-phone border-t border-line bg-surface shadow-[0_-10px_30px_-20px_rgb(15_23_46/0.3)]"
    >
      <ul className="mx-auto grid max-w-content grid-cols-4 gap-1 px-2">
        {items.map(({ to, label, Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="group relative flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 text-small font-normal text-ink-secondary hover:text-ink"
              activeProps={{
                className: "font-bold text-trust",
                "aria-current": "page",
              }}
            >
              <span
                aria-hidden="true"
                className="absolute top-0 h-1 w-8 rounded-b-chip bg-trust opacity-0 group-aria-[current=page]:opacity-100"
              />
              <Icon aria-hidden="true" />
              <span className="max-w-full truncate">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
