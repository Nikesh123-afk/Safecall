import { WORDS } from "./words";

/** FNV-1a 32-bit hash: tiny, deterministic and identical on every device. */
export function fnv1a(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const DAY_MS = 86400000;

/**
 * THE safeword algorithm. Home, Panic and Vault all get the word from here (via safewordFor),
 * so they can never disagree. Do not change: every family phone must compute the same word.
 *
 * dayNumber counts whole UTC days, so the word changes at 00:00 UTC on every phone at once
 * (5:45 AM in Nepal, 5:30 AM in India, 4:00 AM in Dubai). A family split across time zones
 * always sees the same word.
 */
export function getTodaysSafeword(familySeed: string, wordPool: readonly string[]): string {
  const today = new Date();
  const dayNumber = Math.floor(today.getTime() / 86400000);
  const combined = familySeed + ":" + dayNumber;
  let hash = 0;
  for (let i = 0; i < combined.length; i++) {
    hash = (hash << 5) - hash + combined.charCodeAt(i);
    hash = hash & hash;
  }
  return wordPool[Math.abs(hash) % wordPool.length]!;
}

/**
 * Today's word for a family. The seed is upper-cased first so "sharma01" typed on one phone and
 * "SHARMA01" on another give the same word (joining always upper-cases the key).
 */
export function safewordFor(familySeed: string): string {
  return getTodaysSafeword(familySeed.toUpperCase(), WORDS);
}

/** When today's word changes: the next 00:00 UTC, shown to the family in their local time. */
export function nextSafewordChange(now: number = Date.now()): Date {
  return new Date((Math.floor(now / DAY_MS) + 1) * DAY_MS);
}

const SEED_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L confusion

export function generateSeed(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => SEED_CHARS[b % SEED_CHARS.length]).join("");
}

/** Any 8 letters/digits (e.g. the demo's "sharma01"); generated seeds avoid look-alikes. */
export function isValidSeed(s: string): boolean {
  return /^[A-Z0-9]{8}$/.test(s.toUpperCase());
}

/** 6-digit invite code derived from the seed, used as a typo check when joining. */
export function inviteCodeFor(seed: string): string {
  return String(fnv1a(seed.toUpperCase() + ":invite") % 1_000_000).padStart(6, "0");
}
