import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

// Guards the class merger: design-token sizes and colours must both survive.
describe("cn() knows the design tokens", () => {
  it("keeps a text size next to a text colour", () => {
    expect(cn("text-small font-semibold", "text-ink")).toBe("text-small font-semibold text-ink");
    expect(cn("text-body", "text-on-color")).toBe("text-body text-on-color");
  });

  it("still lets a later class of the same kind win", () => {
    expect(cn("text-trust", "text-danger")).toBe("text-danger");
    expect(cn("text-small", "text-h1")).toBe("text-h1");
    expect(cn("bg-trust", "bg-surface")).toBe("bg-surface");
    expect(cn("rounded-card", "rounded-chip")).toBe("rounded-chip");
  });
});
