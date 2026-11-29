import { afterEach, describe, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
import {
  generateSeed,
  getTodaysSafeword,
  inviteCodeFor,
  isValidSeed,
  nextSafewordChange,
  safewordFor,
} from "@/lib/safeword";
import { WORDS } from "@/lib/words";
import { decryptJson, encryptJson } from "@/lib/vault-crypto";
import en from "@/locales/en.json";
import ne from "@/locales/ne.json";
import hi from "@/locales/hi.json";

if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, "crypto", { value: webcrypto });

// The algorithm exactly as specified, kept verbatim as the reference implementation.
/* eslint-disable */
// prettier-ignore
function referenceSafeword(familySeed: string, wordPool: readonly string[]) {
  const today = new Date();
  const dayNumber = Math.floor(today.getTime() / 86400000);
  const combined = familySeed + ":" + dayNumber;
  let hash = 0;
  for (let i = 0; i < combined.length; i++) {
    hash = ((hash << 5) - hash) + combined.charCodeAt(i);
    hash = hash & hash;
  }
  return wordPool[Math.abs(hash) % wordPool.length];
}
/* eslint-enable */

const at = (iso: string) => vi.setSystemTime(new Date(iso));

describe("safeword rotation", () => {
  afterEach(() => vi.useRealTimers());

  it("matches the specified algorithm exactly, every day for a year", () => {
    vi.useFakeTimers();
    for (const seed of ["SHARMA01", "SHRMA26K", "ABCD2345", "ZZZZZZZZ"]) {
      for (let d = 0; d < 365; d++) {
        vi.setSystemTime(Date.UTC(2026, 0, 1, 12) + d * 86400000);
        expect(getTodaysSafeword(seed, WORDS)).toBe(referenceSafeword(seed, WORDS));
      }
    }
  });

  it("has a pool of exactly 500 unique, easy-to-say words", () => {
    expect(WORDS).toHaveLength(500);
    expect(new Set(WORDS).size).toBe(500);
    for (const w of WORDS) expect(w).toMatch(/^[A-Z]{3,}$/);
    for (const w of ["KAALU", "SAGARMATHA", "DASHAIN", "MOMO", "LASSI", "EVEREST", "MOUNTAIN"])
      expect(WORDS).toContain(w);
  });

  it("never uses words a scammer would say anyway", () => {
    for (const w of [
      "AAMA",
      "BUBA",
      "DAI",
      "BHAI",
      "MAMA",
      "LAKH",
      "HAJAR",
      "DUI",
      "BUS",
      "GHAR",
      "KATHMANDU",
      "MAYA",
    ])
      expect(WORDS).not.toContain(w);
  });

  it("gives every phone the same word all UTC day, whatever its time zone", () => {
    vi.useFakeTimers();
    at("2026-11-29T00:00:00Z"); // 5:45 AM in Kathmandu, 4 AM in Dubai
    const w = safewordFor("sharma01");
    at("2026-11-29T23:59:59Z");
    expect(safewordFor("SHARMA01")).toBe(w); // seed case does not matter
  });

  it("changes at 00:00 UTC and differs between families", () => {
    vi.useFakeTimers();
    const words = new Set<string>();
    for (let d = 0; d < 30; d++) {
      vi.setSystemTime(Date.UTC(2026, 0, 1, 6) + d * 86400000);
      words.add(safewordFor("SHRMA26K"));
    }
    expect(words.size).toBeGreaterThan(20);
    at("2026-06-01T10:00:00Z");
    const fams = new Set(
      ["AAAAAAAA", "BBBBBBBB", "CCCCCCCC", "DDDDDDDD"].map((s) => safewordFor(s)),
    );
    expect(fams.size).toBeGreaterThan(1);
  });

  it("reports the next change as the coming 00:00 UTC", () => {
    expect(nextSafewordChange(Date.parse("2026-11-29T18:30:00Z")).toISOString()).toBe(
      "2026-11-30T00:00:00.000Z",
    );
  });
});

describe("family seed and invite code", () => {
  it("generates valid 8-character seeds without confusing characters", () => {
    for (let i = 0; i < 50; i++) {
      const s = generateSeed();
      expect(isValidSeed(s)).toBe(true);
      expect(s).not.toMatch(/[01OIL]/);
    }
  });

  it("derives a stable 6-digit invite code", () => {
    expect(inviteCodeFor("SHRMA26K")).toMatch(/^\d{6}$/);
    expect(inviteCodeFor("SHRMA26K")).toBe(inviteCodeFor("shrma26k"));
  });
});

describe("vault encryption", () => {
  it("round-trips and never stores plaintext", async () => {
    const vault = [{ id: "v1", q: "What was our first dog's name?", a: "Kaalu" }];
    const blob = await encryptJson("SHRMA26K", vault);
    expect(blob.ct).not.toContain("Kaalu");
    expect(atob(blob.ct)).not.toContain("Kaalu");
    expect(await decryptJson("SHRMA26K", blob)).toEqual(vault);
  });

  it("refuses to decrypt with the wrong family key", async () => {
    const blob = await encryptJson("SHRMA26K", { a: 1 });
    await expect(decryptJson("XXXXXXXX", blob)).rejects.toBeTruthy();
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
