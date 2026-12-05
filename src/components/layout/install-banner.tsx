import { useEffect, useState } from "react";
import { Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useStore } from "@/features/family/store";
import { cn } from "@/lib/utils";

const HIDDEN_KEY = "eg:installHidden";

type Kind = "prompt" | "ios" | "menu";

/** Which way this phone can add SafeCall to its home screen; null when it should not ask. */
function useInstallKind(canPrompt: boolean): Kind | null {
  const [kind, setKind] = useState<Kind | null>(null);
  useEffect(() => {
    const installed =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    // Laptops show the app in a phone frame; only real phones are asked.
    const phone = window.matchMedia("(pointer: coarse)").matches && window.innerWidth < 640;
    if (installed || !phone || localStorage.getItem(HIDDEN_KEY)) return setKind(null);
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    setKind(canPrompt ? "prompt" : ios ? "ios" : "menu");
  }, [canPrompt]);
  return kind;
}

/**
 * "Add SafeCall to your home screen", so it opens full screen like an app, without the
 * browser's address bar. Android gets the browser's install button; iPhone (which has none)
 * and other browsers get the two taps to do it. Hidden once installed or dismissed.
 */
export function InstallBanner({ className }: { className?: string }) {
  const { installPrompt, t } = useStore();
  const kind = useInstallKind(!!installPrompt);
  const [hidden, setHidden] = useState(false);
  if (!kind || hidden) return null;
  const hide = () => {
    localStorage.setItem(HIDDEN_KEY, "1");
    setHidden(true);
  };
  return (
    <Card className={cn("mt-4 border-2 border-trust text-left", className)}>
      <p className="flex items-center gap-2 text-h2 font-bold text-ink">
        <Smartphone className="shrink-0 text-trust" aria-hidden="true" /> {t("install.title")}
      </p>
      <p className="mt-1">{t("install.text")}</p>
      {kind !== "prompt" && (
        <p className="mt-2 font-semibold">
          {t(kind === "ios" ? "install.iosSteps" : "install.menuSteps")}
        </p>
      )}
      <div className="mt-3 grid gap-3">
        {kind === "prompt" && installPrompt && (
          <Button variant="trust" onClick={() => installPrompt().catch(() => undefined)}>
            {t("install.button")}
          </Button>
        )}
        <Button variant="ghost" onClick={hide}>
          {t("install.later")}
        </Button>
      </div>
    </Card>
  );
}
