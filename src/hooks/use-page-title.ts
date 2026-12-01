import { useEffect } from "react";
import { useStore } from "@/features/family/store";

/** Sets the browser tab title in the current language, e.g. "Safety check · SafeCall". */
export function usePageTitle(title: string) {
  const { t } = useStore();
  const app = t("app.name");
  useEffect(() => {
    document.title = title && title !== app ? `${title} · ${app}` : app;
  }, [title, app]);
}
