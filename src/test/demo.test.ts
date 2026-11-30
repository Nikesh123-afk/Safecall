import { beforeEach, describe, expect, it } from "vitest";
import {
  DEMO_FLAG,
  DEMO_SEED,
  clearDemoStorage,
  readDemoStorage,
  seedDemoStorage,
} from "@/lib/store";
import { inviteCodeFor, isValidSeed, safewordFor } from "@/lib/safeword";

const NOW = new Date(2026, 10, 29, 12, 0).getTime();
const H = 3600000;

describe("demo seeding", () => {
  beforeEach(() => localStorage.clear());

  it("writes the requested keys to localStorage", () => {
    seedDemoStorage(NOW);
    expect(localStorage.getItem("userName")).toBe("Sita");
    expect(localStorage.getItem("familySeed")).toBe("sharma01");
    const members = JSON.parse(localStorage.getItem("familyMembers")!);
    expect(members.map((m: { name: string; role: string }) => `${m.name}/${m.role}`)).toEqual([
      "Rajesh/Son",
      "Priya/Daughter",
    ]);
    expect(members[0].lastCheckIn).toBe(NOW - 1 * H);
    expect(members[1].lastCheckIn).toBe(NOW - 3 * H);
    const vault = JSON.parse(localStorage.getItem("vaultQuestions")!);
    expect(vault).toHaveLength(3);
    expect(vault[0]).toMatchObject({ q: "What did Buwa name the old radio?", a: "Hari Bahadur" });
    // Per tab: a fresh visit to the link opens the real app, not the demo.
    expect(sessionStorage.getItem(DEMO_FLAG)).toBe("1");
    expect(localStorage.getItem(DEMO_FLAG)).toBeNull();
  });

  it("reads back a complete, working family", () => {
    seedDemoStorage(NOW);
    const d = readDemoStorage()!;
    expect(d.circle?.seed).toBe(DEMO_SEED);
    const me = d.members.find((m) => m.isMe)!;
    expect(me.name).toBe("Sita");
    expect(me.role).toBe("mother");
    const rajesh = d.members.find((m) => m.name === "Rajesh")!;
    expect(rajesh).toMatchObject({ role: "son", place: "Dubai", lastCheckIn: NOW - H });
    expect(rajesh.phone).toMatch(/^\+971/);
    expect(d.members.find((m) => m.name === "Priya")?.role).toBe("daughter");
    expect(d.vault.map((v) => v.a)).toEqual(["Hari Bahadur", "Captain Kera", "Pani puri"]);
  });

  it("returns null for damaged demo data instead of crashing", () => {
    seedDemoStorage(NOW);
    localStorage.setItem("familyMembers", "{not json");
    expect(readDemoStorage()).toBeNull();
  });

  it("clears every demo key on exit", () => {
    seedDemoStorage(NOW);
    clearDemoStorage();
    for (const k of ["userName", "familySeed", "familyMembers", "vaultQuestions", DEMO_FLAG]) {
      expect(localStorage.getItem(k)).toBeNull();
    }
    expect(sessionStorage.getItem(DEMO_FLAG)).toBeNull();
  });

  it("uses a family key the app accepts for safewords and joining", () => {
    expect(isValidSeed(DEMO_SEED)).toBe(true);
    expect(safewordFor(DEMO_SEED)).toMatch(/^[A-Z]+$/);
    expect(inviteCodeFor(DEMO_SEED)).toMatch(/^\d{6}$/);
  });
});
