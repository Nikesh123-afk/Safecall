import { forwardRef, type ButtonHTMLAttributes, type ComponentType } from "react";
import { Slot, Slottable } from "@radix-ui/react-slot";
import { Loader2, type LucideProps } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The one button for the whole app.
 *
 * Variants (colour meaning is fixed by the design tokens):
 * - danger: red, for the scary-call path and "this is a scam" actions
 * - trust: blue, for neutral main actions (continue, save, share)
 * - safe: green, for "it's really them" and "I'm safe"
 * - outline: blue outline, for the second choice on a screen
 * - ghost: no fill, for back / cancel / quiet actions
 *
 * Filled variants glow softly in their own colour (lift-*).
 * Every variant: 56px minimum height, full width, 18px semibold label, optional leading icon,
 * hover, pressed (scale 0.98), 3px focus ring, disabled (50% + not-allowed) and loading
 * (spinner replaces the icon, label stays, width does not change).
 *
 * Use `asChild` to style a <Link> or <a> as a button.
 */
export type ButtonVariant = "danger" | "trust" | "safe" | "outline" | "ghost";

const VARIANTS: Record<ButtonVariant, string> = {
  danger: "lift-danger bg-danger text-on-color hover:bg-danger-hover",
  trust: "lift-trust bg-trust text-on-color hover:bg-trust-hover",
  safe: "lift-safe bg-safe text-on-color hover:bg-safe-hover",
  outline: "border-2 border-trust bg-surface text-trust hover:bg-trust-tint",
  ghost: "bg-transparent text-trust underline underline-offset-4 hover:bg-trust-tint",
};

export function buttonClasses(variant: ButtonVariant = "danger", className?: string) {
  return cn(
    "pressable inline-flex min-h-14 w-full min-w-0 items-center justify-center gap-2 rounded-button px-4 py-3",
    "text-center text-body font-semibold break-words",
    "disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
    VARIANTS[variant],
    className,
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  icon?: ComponentType<LucideProps>;
  loading?: boolean;
  asChild?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "danger",
    icon: Icon,
    loading = false,
    asChild = false,
    className,
    children,
    disabled,
    ...props
  },
  ref,
) {
  const Comp = asChild ? Slot : "button";
  const lead = loading ? (
    <Loader2 className="shrink-0 animate-spin" aria-hidden="true" />
  ) : Icon ? (
    <Icon className="shrink-0" aria-hidden="true" />
  ) : null;
  return (
    <Comp
      ref={ref}
      className={buttonClasses(variant, className)}
      {...(asChild
        ? { "aria-disabled": disabled || loading || undefined }
        : { disabled: disabled || loading, type: props.type ?? "button" })}
      aria-busy={loading || undefined}
      {...props}
    >
      {lead}
      <Slottable>{children}</Slottable>
    </Comp>
  );
});
