import { useState } from "react";
import { KeyRound } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { useToast } from "@/components/ui/toast";
import { useStore } from "@/features/family/store";

/** Change family code (F18): new key, new words. Synced phones switch by themselves. */
export function ChangeCode({ onDone }: { onDone: () => void }) {
  const { t, changeFamilyCode, synced } = useStore();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <div className="space-y-2">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="ghost"
            icon={KeyRound}
            loading={busy}
            className="w-auto px-3 text-danger hover:bg-danger-tint"
          >
            {t("family.changeCode")}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("family.changeTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("family.changeText")} {t(synced ? "family.changeSynced" : "family.changeOffline")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                setBusy(true);
                setFailed(false);
                try {
                  await changeFamilyCode();
                  toast(t("family.changed"));
                  onDone();
                } catch {
                  setFailed(true);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {t("family.changeCode")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {failed && <Message tone="danger">{t("onboarding.needsInternet")}</Message>}
    </div>
  );
}
