import { afterEach, describe, expect, it, vi } from "vitest";
import { createHash, createHmac, webcrypto } from "node:crypto";
import {
  dayNumber,
  formatSeed,
  generateSeed,
  graceWord,
  inviteCodeFor,
  isValidSeed,
  isWeakAnswer,
  nextSafewordChange,
  safewordFor,
  wordForDay,
} from "@/features/security/safeword";
import { hmacSha256, sha256, toHex, utf8 } from "@/features/security/sha256";
import { WORDS } from "@/features/security/words";
import { decryptJson, encryptJson, lock, unlock } from "@/features/security/vault-crypto";
import en from "@/locales/en.json";
import ne from "@/locales/ne.json";
import hi from "@/locales/hi.json";

if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, "crypto", { value: webcrypto });

// The spec's algorithm, written with Node's own crypto as the reference implementation:
//   mac = HMAC-SHA256(key = family key, message = day); index = first 4 bytes mod list length
function referenceWord(familyKey: string, day: number) {
  const mac = createHmac("sha256", familyKey).update(String(day)).digest();
  return WORDS[mac.readUInt32BE(0) % WORDS.length];
}

const at = (iso: string) => vi.setSystemTime(new Date(iso));

describe("SHA-256 and HMAC (used for the daily word)", () => {
  it("match Node's crypto for many lengths, including block edges", () => {
    for (const n of [0, 1, 3, 55, 56, 63, 64, 65, 119, 120, 128, 300]) {
      const msg = "x".repeat(n);
      expect(toHex(sha256(utf8(msg)))).toBe(createHash("sha256").update(msg).digest("hex"));
      for (const key of ["k", "SHRMA26KABCDEFGH", "k".repeat(64), "k".repeat(100)])
        expect(toHex(hmacSha256(utf8(key), utf8(msg)))).toBe(
          createHmac("sha256", key).update(msg).digest("hex"),
        );
    }
  });
});

describe("safeword rotation", () => {
  afterEach(() => vi.useRealTimers());

  it("matches the specified HMAC algorithm exactly, every day for a year", () => {
    for (const seed of ["SHARMA01", "SHRMA26KABCDEFGH", "ABCD2345EFGH6789", generateSeed()]) {
      for (let d = 0; d < 365; d++) {
        const day = dayNumber(Date.UTC(2026, 0, 1, 12)) + d;
        expect(wordForDay(seed, day)).toBe(referenceWord(seed, day));
      }
    }
  });

  it("ignores case and dashes in the family key", () => {
    expect(wordForDay("abcd-2345-efgh-6789", 20000)).toBe(wordForDay("ABCD2345EFGH6789", 20000));
  });

  it("accepts yesterday's word only for 2 hours after the switch", () => {
    const seed = "ABCD2345EFGH6789";
    const g = graceWord(seed, Date.parse("2026-11-29T01:30:00Z"));
    expect(g?.word).toBe(wordForDay(seed, dayNumber(Date.parse("2026-11-28T12:00:00Z"))));
    expect(g?.until.toISOString()).toBe("2026-11-29T02:00:00.000Z");
    expect(graceWord(seed, Date.parse("2026-11-29T02:00:00Z"))).toBeNull();
    expect(graceWord(seed, Date.parse("2026-11-29T15:00:00Z"))).toBeNull();
  });

  it("gives Kathmandu and Dubai the same word even when their calendar dates differ", () => {
    const seed = "ABCD2345EFGH6789";
    // The same moment: 01:00 on 30 Nov in Kathmandu (UTC+5:45) is 23:15 on 29 Nov in Dubai (UTC+4).
    const kathmandu = Date.parse("2026-11-30T01:00:00+05:45");
    const dubai = Date.parse("2026-11-29T23:15:00+04:00");
    expect(kathmandu).toBe(dubai);
    expect(safewordFor(seed, kathmandu)).toBe(safewordFor(seed, dubai));
    // Both phones also switch together at 00:00 UTC: 05:45 in Kathmandu, 04:00 in Dubai.
    const ktmSwitch = nextSafewordChange(Date.parse("2026-11-30T05:00:00+05:45"));
    const dxbSwitch = nextSafewordChange(Date.parse("2026-11-30T03:15:00+04:00"));
    expect(ktmSwitch.toISOString()).toBe("2026-11-30T00:00:00.000Z");
    expect(dxbSwitch.toISOString()).toBe(ktmSwitch.toISOString());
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
  it("generates valid 16-character keys without confusing characters", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const s = generateSeed();
      expect(s).toHaveLength(16);
      expect(isValidSeed(s)).toBe(true);
      expect(s).not.toMatch(/[01OIL]/);
      seen.add(s);
    }
    expect(seen.size).toBe(50);
    expect(formatSeed("ABCD2345EFGH6789")).toBe("ABCD-2345-EFGH-6789");
    expect(isValidSeed("abcd-2345-efgh-6789")).toBe(true);
    expect(isValidSeed("SHORT")).toBe(false);
  });

  it("warns about backup answers that are easy to guess", () => {
    for (const a of ["ab", "1998", "12/05/1970", "born 2001", "  x "])
      expect(isWeakAnswer(a)).toBe(true);
    for (const a of ["Hari Bahadur", "Captain Kera", "blue bicycle", "Kaalu", ""])
      expect(isWeakAnswer(a)).toBe(false);
  });

  it("derives a stable 6-digit invite code", () => {
    expect(inviteCodeFor("SHRMA26K")).toMatch(/^\d{6}$/);
    expect(inviteCodeFor("SHRMA26K")).toBe(inviteCodeFor("shrma26k"));
  });
});

describe("sync locking", () => {
  it("locks to one string and unlocks only with the same key and salt", async () => {
    const s = await lock("ABCD2345EFGH6789", { name: "Linda" }, "safecall-circle:c1");
    expect(s).not.toContain("Linda");
    expect(await unlock("ABCD2345EFGH6789", s, "safecall-circle:c1")).toEqual({ name: "Linda" });
    await expect(unlock("ABCD2345EFGH6789", s, "safecall-circle:c2")).rejects.toBeTruthy();
    await expect(unlock("WRONGKEY12345678", s, "safecall-circle:c1")).rejects.toBeTruthy();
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
