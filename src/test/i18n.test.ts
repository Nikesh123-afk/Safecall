import { describe, expect, it } from "vitest";
import { formatDay, formatTime } from "@/lib/i18n";
import en from "@/locales/en.json";
import ne from "@/locales/ne.json";
import hi from "@/locales/hi.json";

// Browsers ship no Nepali date data and fall back to English, so Nepali is formatted by hand.
describe("dates and times in Nepali", () => {
  const morning = new Date(2026, 10, 29, 5, 45); // Sunday 29 November 2026, 5:45 am

  it("uses Nepali day and month names with Devanagari digits", () => {
    expect(formatDay("ne", morning)).toBe("आइतबार, २९ नोभेम्बर");
  });

  it("says the time of day the way people say it", () => {
    expect(formatTime("ne", morning)).toBe("बिहान ५:४५");
    expect(formatTime("ne", new Date(2026, 10, 29, 14, 5))).toBe("दिउँसो २:०५");
    expect(formatTime("ne", new Date(2026, 10, 29, 18, 30))).toBe("बेलुका ६:३०");
    expect(formatTime("ne", new Date(2026, 10, 29, 0, 0))).toBe("राति १२:००");
  });

  it("never leaves Latin letters in Nepali output", () => {
    for (let h = 0; h < 24; h++)
      expect(formatTime("ne", new Date(2026, 0, 1, h, 7))).not.toMatch(/[A-Za-z0-9]/);
  });
});

describe("translations", () => {
  type Tree = { [k: string]: unknown };
  const flat = (o: Tree, p = ""): [string, unknown][] =>
    Object.entries(o).flatMap(([k, v]) =>
      v && typeof v === "object" && !Array.isArray(v)
        ? flat(v as Tree, `${p}${k}.`)
        : [[`${p}${k}`, v] as [string, unknown]],
    );
  const enKeys = flat(en as Tree);

  for (const [name, dict] of [
    ["ne", ne],
    ["hi", hi],
  ] as const) {
    it(`${name} has every English string, with the same placeholders`, () => {
      const other = new Map(flat(dict as Tree));
      for (const [k, v] of enKeys) {
        expect(other.has(k), `${name} is missing ${k}`).toBe(true);
        if (typeof v === "string") {
          const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");
          expect(vars(String(other.get(k))), `${name}.${k} placeholders`).toBe(vars(v));
        }
        if (Array.isArray(v))
          expect((other.get(k) as unknown[]).length, `${name}.${k} length`).toBe(v.length);
      }
    });
  }
});
