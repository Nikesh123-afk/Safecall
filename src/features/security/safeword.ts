import { WORDS } from "./words";
import { hmacSha256, utf8 } from "./sha256";

/** FNV-1a 32-bit hash: tiny and deterministic. Only used for the offline invite typo check. */
export function fnv1a(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export const DAY_MS = 86400000;

/** Whole UTC days since 1 Jan 1970. Every phone in the world agrees on this number. */
export const dayNumber = (t: number = Date.now()) => Math.floor(t / DAY_MS);

/** Family keys are compared without case, spaces or dashes ("abcd-efgh" = "ABCDEFGH"). */
export const normalizeSeed = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

/**
 * THE daily word. Home, Panic and Vault all get the word from here, so they can never disagree.
 *
 *   mac   = HMAC-SHA256(key = family key, message = day number)
 *   index = first 4 bytes of mac, as a number, mod the word list length
 *
 * HMAC is a keyed cryptographic hash: seeing any number of past words tells an attacker nothing
 * about the key or about tomorrow's word. (A plain, fast hash would let someone who heard a few
 * words try every possible key on a laptop.) The day counts UTC days, so the word changes at
 * 00:00 UTC on every phone at once: 5:45 AM in Nepal, 5:30 AM in India, 4:00 AM in Dubai.
 */
export function wordForDay(familySeed: string, day: number): string {
  const mac = hmacSha256(utf8(normalizeSeed(familySeed)), utf8(String(day)));
  const n = new DataView(mac.buffer, mac.byteOffset, 4).getUint32(0);
  return WORDS[n % WORDS.length]!;
}

/** Today's word for a family. */
export function safewordFor(familySeed: string, now: number = Date.now()): string {
  return wordForDay(familySeed, dayNumber(now));
}

/** When today's word changes: the next 00:00 UTC, shown to the family in their local time. */
export function nextSafewordChange(now: number = Date.now()): Date {
  return new Date((dayNumber(now) + 1) * DAY_MS);
}

/** For the first 2 hours after the switch, a caller may still have yesterday's word in mind. */
export const GRACE_MS = 2 * 3600000;

/** Yesterday's word and until when it is still accepted, or null outside the 2-hour window. */
export function graceWord(familySeed: string, now: number = Date.now()) {
  const since = now - dayNumber(now) * DAY_MS;
  if (since >= GRACE_MS) return null;
  return {
    word: wordForDay(familySeed, dayNumber(now) - 1),
    until: new Date(dayNumber(now) * DAY_MS + GRACE_MS),
  };
}

const SEED_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // 31 characters, no 0/O/1/I/L confusion

/** Random characters from SEED_CHARS, without modulo bias. */
export function randomChars(n: number): string {
  let out = "";
  const buf = new Uint8Array(1);
  while (out.length < n) {
    crypto.getRandomValues(buf);
    const b = buf[0]!;
    if (b < 248) out += SEED_CHARS[b % 31]; // 248 = 8 * 31
  }
  return out;
}

/** A new family key: 16 characters, about 79 bits of randomness. Far too many to guess. */
export function generateSeed(): string {
  return randomChars(16);
}

/** "ABCDEFGHJKMNPQRS" → "ABCD-EFGH-JKMN-PQRS", easier to read aloud and type. */
export const formatSeed = (s: string) =>
  normalizeSeed(s)
    .match(/.{1,4}/g)
    ?.join("-") ?? "";

/** 16-character keys; 8 characters is still accepted for the demo family and early testers. */
export function isValidSeed(s: string): boolean {
  return /^([A-Z0-9]{8}|[A-Z0-9]{16})$/.test(normalizeSeed(s));
}

/** 6-digit check code derived from the key: catches typing mistakes when joining offline. */
export function inviteCodeFor(seed: string): string {
  return String(fnv1a(normalizeSeed(seed) + ":invite") % 1_000_000).padStart(6, "0");
}

/**
 * A backup answer that is easy to find or guess: under 3 letters, only digits, a year, or a
 * date. Made-up answers ("blue bicycle") are safest. Used to warn, never to block.
 */
export function isWeakAnswer(a: string): boolean {
  const s = a.trim();
  if (!s) return false;
  if (s.replace(/\s/g, "").length < 3) return true;
  if (/^[\d\s./-]+$/.test(s)) return true; // 1998, 12/05, 2052-01-14
  if (/\b(19|20)\d{2}\b/.test(s)) return true; // contains a year
  return false;
}
