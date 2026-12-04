import { Phone } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { useStore } from "@/features/family/store";

/**
 * Emergency numbers for the countries SafeCall's families most often live in. SafeCall does not
 * know where the user is (no location, by design), so it shows the main ones side by side
 * instead of guessing one. Number first and large: in a crisis people scan for digits.
 */
export const EMERGENCY_NUMBERS = [
  { number: "911", country: "report.us" },
  { number: "999", country: "report.uk" },
  { number: "112", country: "report.in" },
  { number: "100", country: "report.np" },
] as const;

export function EmergencyNumbers({ label }: { label: string }) {
  const { t } = useStore();
  return (
    <div role="group" aria-labelledby="emergency-label" className="space-y-2">
      <p id="emergency-label" className="flex items-center gap-2 font-bold text-danger">
        <Phone className="shrink-0" aria-hidden="true" />
        {label}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {EMERGENCY_NUMBERS.map(({ number, country }) => (
          <a
            key={number}
            href={`tel:${number}`}
            className={buttonClasses("danger", "flex-col gap-0 py-2")}
          >
            <span className="text-h2 leading-tight font-bold">{number}</span>
            <span className="text-small">{t(country)}</span>
          </a>
        ))}
      </div>
    </div>
  );
}
