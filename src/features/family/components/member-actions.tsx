import { CheckCircle2, Phone, Trash2 } from "lucide-react";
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
import { useStore } from "@/features/family/store";
import type { Member } from "@/features/family/types";

/**
 * Under each family member: call their saved number, "Mark safe" (a check-in on their
 * behalf, e.g. after a call-back), and remove (asks first; a removed phone loses access).
 */
export function MemberActions({
  m,
  busy,
  onSafe,
  onRemove,
}: {
  m: Member;
  busy: boolean;
  onSafe: () => void;
  onRemove: () => void;
}) {
  const { t } = useStore();
  return (
    <div className="mt-4 grid gap-3">
      {m.phone && (
        <Button asChild variant="outline" icon={Phone}>
          <a href={`tel:${m.phone}`}>
            {t("family.call")} {m.phone}
          </a>
        </Button>
      )}
      <Button variant="outline" icon={CheckCircle2} disabled={busy} onClick={onSafe}>
        {t("family.markSafe")}
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost" icon={Trash2} className="text-danger">
            {t("family.remove")}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("family.removeTitle", { name: m.name })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t(m.app ? "family.removeTextApp" : "family.removeText")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={onRemove}>{t("family.remove")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
