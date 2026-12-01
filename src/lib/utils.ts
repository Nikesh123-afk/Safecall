import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/*
 * tailwind-merge must know the design tokens (src/styles/design-tokens.css). Without this it reads
 * custom names like `text-small` as a colour and silently deletes it whenever a colour class
 * such as `text-ink` is in the same list.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["display", "hero", "h1", "h2", "instruction", "body", "small", "safeword"],
      color: [
        "danger",
        "danger-hover",
        "danger-tint",
        "trust",
        "trust-hover",
        "trust-tint",
        "safe",
        "safe-hover",
        "safe-tint",
        "caution",
        "caution-tint",
        "ink",
        "ink-secondary",
        "on-color",
        "surface",
        "canvas",
        "line",
        "overlay",
      ],
      radius: ["card", "button", "chip"],
      shadow: ["card"],
      font: ["sans", "display", "mono"],
      tracking: ["safeword"],
      container: ["content", "wide"],
      breakpoint: ["xs"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
