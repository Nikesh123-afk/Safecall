import { useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { INPUT, LABEL } from "@/components/ui/form-styles";
import { useToast } from "@/components/ui/toast";
import { useStore } from "@/features/family/store";

/** Daily check-in reminder (F20): a time, saved on this phone, plus a notification if allowed. */
export function ReminderSetting() {
  const { t, reminder, setReminder } = useStore();
  const toast = useToast();
  const [time, setTime] = useState(reminder ?? "20:00");
  return (
    <Card className="space-y-3">
      <p className="flex items-center gap-2 font-bold">
        <Bell className="shrink-0 text-trust" aria-hidden="true" />
        {t("reminder.title")}
      </p>
      <p>{t("reminder.text")}</p>
      <label className="block space-y-1">
        <span className={LABEL}>{t("reminder.time")}</span>
        <input
          type="time"
          className={INPUT}
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />
      </label>
      <Button
        variant="trust"
        icon={Bell}
        onClick={async () => {
          const notif = await setReminder(time);
          toast(notif ? t("reminder.saved", { time }) : t("reminder.noNotif"));
        }}
      >
        {t("reminder.on")}
      </Button>
      {reminder && (
        <Button variant="ghost" icon={BellOff} onClick={() => void setReminder(null)}>
          {t("reminder.off")}
        </Button>
      )}
      <p className="text-small text-ink-secondary">{t("reminder.note")}</p>
    </Card>
  );
}
