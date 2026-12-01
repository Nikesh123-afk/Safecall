import { useState } from "react";
import { Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { INPUT, LABEL } from "@/components/ui/form-styles";
import { useStore } from "@/features/family/store";
import { ROLES, type Role } from "@/features/family/types";

const EMPTY_FORM = { name: "", role: "son" as Role, phone: "", place: "" };

/**
 * Add a family member by hand: someone without SafeCall (yet), so the panic screen can still
 * offer "Call {name}". Only the name is required.
 *
 * `run` is the page's runner: it shows the saving spinner and any error in one place.
 */
export function AddMemberForm({
  busy,
  run,
  onClose,
}: {
  busy: boolean;
  run: (fn: () => Promise<void>) => Promise<void>;
  onClose: () => void;
}) {
  const { t, addMember } = useStore();
  const [form, setForm] = useState(EMPTY_FORM);
  return (
    <Card className="space-y-4 border-2 border-trust">
      <h2 className="text-h2 font-bold">{t("family.addTitle")}</h2>
      <label className="block space-y-1">
        <span className={LABEL}>{t("family.name")}</span>
        <input
          className={INPUT}
          value={form.name}
          maxLength={40}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
      </label>
      <label className="block space-y-1">
        <span className={LABEL}>{t("family.role")}</span>
        <select
          className={INPUT}
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {t(`roles.${r}`)}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1">
        <span className={LABEL}>{t("family.phone")}</span>
        <input
          className={INPUT}
          type="tel"
          inputMode="tel"
          value={form.phone}
          placeholder={t("family.phonePh")}
          maxLength={20}
          // Digits, "+" and spaces only: the number is dialled as typed.
          onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/[^\d+ ]/g, "") })}
        />
      </label>
      <label className="block space-y-1">
        <span className={LABEL}>{t("family.place")}</span>
        <input
          className={INPUT}
          value={form.place}
          placeholder={t("family.placePh")}
          maxLength={40}
          onChange={(e) => setForm({ ...form, place: e.target.value })}
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="trust"
          icon={Save}
          loading={busy}
          disabled={!form.name.trim()}
          onClick={() =>
            run(async () => {
              await addMember({
                name: form.name.trim(),
                role: form.role,
                ...(form.phone.trim() ? { phone: form.phone.replace(/\s/g, "") } : {}),
                ...(form.place.trim() ? { place: form.place.trim() } : {}),
              });
              onClose();
              setForm(EMPTY_FORM);
            })
          }
        >
          {t("common.save")}
        </Button>
        <Button variant="ghost" icon={X} onClick={onClose}>
          {t("common.cancel")}
        </Button>
      </div>
    </Card>
  );
}
