import { describe, expect, it } from "vitest";
import {
  DAILY_COUNT,
  TOPICS,
  dailyQuestionsFor,
  todaysQuestions,
} from "@/features/security/daily-questions";
import { DAY_MS } from "@/features/security/safeword";
import en from "@/locales/en.json";
import ne from "@/locales/ne.json";
import hi from "@/locales/hi.json";

const SEED = "ABCDEFGHJKMNPQRS";
const DAY = 20423; // 1 Dec 2026

describe("today's family questions", () => {
  it("gives 5 questions, each from a different topic, with an answer from that topic", () => {
    const qs = dailyQuestionsFor(SEED, DAY);
    expect(qs).toHaveLength(DAILY_COUNT);
    expect(new Set(qs.map((q) => q.topic)).size).toBe(DAILY_COUNT);
    for (const q of qs) {
      const topic = TOPICS.find((t) => t.id === q.topic)!;
      expect(topic.answers).toContain(q.answer);
    }
  });

  it("is the same on every phone: same key and day, same questions", () => {
    // Keys are compared without case or dashes, like the family word.
    expect(dailyQuestionsFor("abcd-efgh-jkmn-pqrs", DAY)).toEqual(dailyQuestionsFor(SEED, DAY));
  });

  it("is the same all day and changes at 00:00 UTC", () => {
    const start = DAY * DAY_MS;
    expect(todaysQuestions(SEED, start)).toEqual(todaysQuestions(SEED, start + DAY_MS - 1));
    const sets = new Set(
      Array.from({ length: 30 }, (_, i) => JSON.stringify(dailyQuestionsFor(SEED, DAY + i))),
    );
    expect(sets.size).toBe(30);
  });

  it("differs between families", () => {
    expect(dailyQuestionsFor("ZZZZZZZZZZZZZZZZ", DAY)).not.toEqual(dailyQuestionsFor(SEED, DAY));
  });

  it("uses every topic and answer over time, so no answer is a safe guess", () => {
    const seen = new Map<string, Set<string>>();
    for (let d = 0; d < 3000; d++)
      for (const q of dailyQuestionsFor(SEED, DAY + d)) {
        if (!seen.has(q.topic)) seen.set(q.topic, new Set());
        seen.get(q.topic)!.add(q.answer);
      }
    for (const t of TOPICS) expect(seen.get(t.id)?.size).toBe(t.answers.length);
  });

  it("has question text for every topic in English, Nepali and Hindi", () => {
    for (const dict of [en, ne, hi])
      for (const t of TOPICS) expect(dict.daily.q[t.id]).toMatch(/\?$/);
  });
});
