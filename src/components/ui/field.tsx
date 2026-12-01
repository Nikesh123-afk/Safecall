import { useId, type ReactNode } from "react";
import { HELP, LABEL } from "@/components/ui/form-styles";
import { Message } from "@/components/ui/message";

/**
 * One form field: label above (never placeholder-only), the input, helper text below, then
 * any error. `children` receives the input's id and its aria-describedby, so screen readers
 * read the help and the error with the input.
 */
export function Field({
  label,
  help,
  error,
  children,
}: {
  label: string;
  help?: string;
  error?: string;
  children: (id: string, describedBy: string | undefined) => ReactNode;
}) {
  const id = useId();
  const helpId = `${id}-help`;
  const errId = `${id}-err`;
  const describedBy = [help && helpId, error && errId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      {children(id, describedBy)}
      {help && (
        <p id={helpId} className={HELP}>
          {help}
        </p>
      )}
      {error && (
        <Message tone="danger" id={errId}>
          {error}
        </Message>
      )}
    </div>
  );
}
