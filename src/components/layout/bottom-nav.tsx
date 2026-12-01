import { Link } from "@tanstack/react-router";
import { BookOpen, Home, KeyRound, Users } from "lucide-react";
import { useStore } from "@/features/family/store";

/** 4 tabs, icon + label always visible, 64px tall, active = trust colour + bold label. */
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
      className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface"
    >
      <ul className="mx-auto grid max-w-content grid-cols-4 gap-3 px-2">
        {items.map(({ to, label, Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex min-h-16 flex-col items-center justify-center rounded-button px-1 text-small font-normal text-ink-secondary hover:bg-canvas"
              activeProps={{
                className: "bg-trust-tint font-bold text-trust",
                "aria-current": "page",
              }}
            >
              <Icon aria-hidden="true" />
              <span className="max-w-full truncate">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
