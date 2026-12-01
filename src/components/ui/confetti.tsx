import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** One short, calm burst of confetti. Nothing at all when the phone asks for reduced motion. */
export function Confetti() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    setShow(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  if (!show) return null;
  const colors = ["bg-danger", "bg-trust", "bg-safe", "bg-caution"];
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {Array.from({ length: 16 }, (_, i) => (
        <span
          key={i}
          className={cn("animate-eg-burst absolute top-0 h-3 w-2 rounded-chip", colors[i % 4])}
          style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 4) * 0.08}s` }}
        />
      ))}
    </div>
  );
}
