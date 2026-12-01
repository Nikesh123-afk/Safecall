import { useState } from "react";
import { Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useStore } from "@/features/family/store";

/** "Add SafeCall to your home screen", shown only when the browser offers to install it. */
export function InstallBanner() {
  const { installPrompt, t } = useStore();
  const [hidden, setHidden] = useState(false);
  if (!installPrompt || hidden) return null;
  return (
    <Card className="mt-4 border-2 border-trust text-left">
      <p className="flex items-center gap-2 text-h2 font-bold text-ink">
        <Smartphone className="shrink-0 text-trust" aria-hidden="true" /> {t("install.title")}
      </p>
      <p className="mt-1">{t("install.text")}</p>
      <div className="mt-3 grid gap-3">
        <Button variant="trust" onClick={() => installPrompt().catch(() => undefined)}>
          {t("install.button")}
        </Button>
        <Button variant="ghost" onClick={() => setHidden(true)}>
          {t("install.later")}
        </Button>
      </div>
    </Card>
  );
}
