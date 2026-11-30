/*
 * Two phones, one family, against an in-memory stand-in for the Supabase server.
 * Checks the app's sync logic end to end: create, invite, join, check-ins, "Warn my family",
 * "Change family code", removing a member, and catching up after being offline.
 *
 * The fake server stores each blob together with the key it was "locked" with, and only
 * hands it back to a phone that holds that key, like the real AES-GCM locking does.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { webcrypto } from "node:crypto";

if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, "crypto", { value: webcrypto });

type Locked<T> = { key: string; value: T };
type FakeMember = { profile: Locked<unknown> | null; lastCheckIn: number | null };
type FakeCircle = {
  data: Locked<unknown> | null;
  keyVersion: number;
  rekey: string | null;
  members: Map<string, FakeMember>;
  alerts: { id: string; msg: Locked<{ fromId: string; fromName: string }>; at: number }[];
};

const server = vi.hoisted(() => ({
  circles: new Map<string, FakeCircle>(),
  invites: new Map<string, { circleId: string; seed: string; expiresAt: number }>(),
  n: 0,
  offline: false,
}));

vi.mock("@/lib/sync", () => {
  class NotInCircle extends Error {}
  const net = () => {
    if (server.offline) throw new Error("offline");
  };
  const open = <T,>(l: Locked<T> | null, seeds: string[]) =>
    l && seeds.includes(l.key) ? l.value : null;
  const circle = (id: string) => {
    const c = server.circles.get(id);
    if (!c) throw new NotInCircle();
    return c;
  };
  return {
    syncEnabled: true,
    NotInCircle,
    createCircle: async (seed: string, data: unknown, me: unknown, checkIn: number) => {
      net();
      const circleId = `c${++server.n}`;
      const memberId = `m${++server.n}`;
      server.circles.set(circleId, {
        data: { key: seed, value: data },
        keyVersion: 1,
        rekey: null,
        members: new Map([[memberId, { profile: { key: seed, value: me }, lastCheckIn: checkIn }]]),
        alerts: [],
      });
      return { circleId, memberId, keyVersion: 1 };
    },
    createInvite: async (circleId: string, seed: string) => {
      net();
      const code = `INVITE${String(++server.n).padStart(6, "0")}`;
      server.invites.set(code, { circleId, seed, expiresAt: Date.now() + 600000 });
      return { code, expiresAt: Date.now() + 600000 };
    },
    joinWithInvite: async (code: string) => {
      if (server.offline) return { ok: false, error: "network" };
      const inv = server.invites.get(code);
      if (!inv || inv.expiresAt < Date.now()) return { ok: false, error: "invalid_or_expired" };
      server.invites.delete(code); // works once
      const memberId = `m${++server.n}`;
      circle(inv.circleId).members.set(memberId, { profile: null, lastCheckIn: null });
      return { ok: true, circleId: inv.circleId, memberId, seed: inv.seed };
    },
    pull: async (circleId: string, seeds: string[]) => {
      net();
      const c = circle(circleId);
      return {
        keyVersion: c.keyVersion,
        rekeyLocked: c.rekey,
        data: open(c.data, seeds),
        members: [...c.members].map(([id, m]) => ({
          id,
          profile: open(m.profile, seeds),
          lastCheckIn: m.lastCheckIn,
        })),
        alerts: c.alerts
          .map((a) => {
            const msg = open(a.msg, seeds);
            return msg ? { id: a.id, ...msg, at: a.at } : null;
          })
          .filter(Boolean),
      };
    },
    pushCircle: async (circleId: string, seed: string, data: unknown) => {
      net();
      circle(circleId).data = { key: seed, value: data };
    },
    pushMe: async (
      circleId: string,
      memberId: string,
      seed: string,
      me: unknown,
      last: number | null,
    ) => {
      net();
      const m = circle(circleId).members.get(memberId);
      if (!m) throw new NotInCircle();
      m.profile = { key: seed, value: me };
      m.lastCheckIn = last;
    },
    sendAlert: async (circleId: string, seed: string, fromId: string, fromName: string) => {
      net();
      circle(circleId).alerts.push({
        id: `a${++server.n}`,
        msg: { key: seed, value: { fromId, fromName } },
        at: Date.now(),
      });
    },
    removeRemoteMember: async (memberId: string) => {
      net();
      for (const c of server.circles.values()) c.members.delete(memberId);
    },
    rotateKey: async (
      circleId: string,
      oldSeed: string,
      newSeed: string,
      v: number,
      data: unknown,
    ) => {
      net();
      const c = circle(circleId);
      c.data = { key: newSeed, value: data };
      c.rekey = `${oldSeed}>${newSeed}`;
      c.keyVersion = v + 1;
      return v + 1;
    },
    adoptNewKey: async (_circleId: string, seeds: string[], rekey: string | null) => {
      const [from, to] = (rekey ?? "").split(">");
      return from && seeds.includes(from) ? to : null;
    },
    leave: async () => {},
    subscribe: () => () => {},
  };
});

// Imported after the mock is registered.
const { StoreProvider, useStore } = await import("@/lib/store");
const { generateSeed, safewordFor } = await import("@/lib/safeword");
type Store = ReturnType<typeof useStore>;

/** Mount one "phone" and return a getter for its latest store. */
async function phone() {
  let s: Store | undefined;
  function Probe() {
    s = useStore();
    return null;
  }
  render(
    <StoreProvider>
      <Probe />
    </StoreProvider>,
  );
  await waitFor(() => expect(s?.ready).toBe(true));
  return () => s!;
}

const vault = [{ id: "v1", q: "What did Buwa name the old radio?", a: "Hari Bahadur" }];

beforeAll(() => localStorage.clear());
afterEach(() => {
  server.offline = false;
});

describe("family sync between two phones", () => {
  it("works end to end", async () => {
    // Phone A: Rajesh creates the circle.
    const A = await phone();
    await act(() =>
      A().setup({ name: "Rajesh", role: "son", seed: generateSeed(), familyName: "Sharma", vault }),
    );
    expect(A().synced).toBe(true);
    const inv = await A().createInvite();

    // Phone B: Sita joins with the invite. (Empty storage first: each phone has its own.)
    localStorage.clear();
    const B = await phone();
    let joined!: Awaited<ReturnType<Store["joinRemote"]>>;
    await act(async () => {
      joined = await B().joinRemote(inv.code);
    });
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;
    const j = joined;
    expect(j.data?.vault).toEqual(vault); // the family's questions come along
    await act(() =>
      B().setup({
        name: "Sita",
        role: "mother",
        seed: "",
        familyName: "",
        vault: j.data!.vault,
        joined: j,
      }),
    );

    // The invite works only once.
    expect((await B().joinRemote(inv.code)).ok).toBe(false);

    // Both phones see each other and compute the same word, without sending it.
    await act(() => A().syncNow());
    await act(() => B().syncNow());
    expect(
      A()
        .data.members.map((m) => m.name)
        .sort(),
    ).toEqual(["Rajesh", "Sita"]);
    expect(
      B()
        .data.members.map((m) => m.name)
        .sort(),
    ).toEqual(["Rajesh", "Sita"]);
    expect(safewordFor(B().data.circle!.seed)).toBe(safewordFor(A().data.circle!.seed));
    expect(B().data.vault).toEqual(vault);

    // Rajesh checks in in Dubai; Sita's phone shows it.
    const before = Date.now();
    await act(() => A().checkIn());
    await act(() => B().syncNow());
    const rajesh = B().data.members.find((m) => m.name === "Rajesh")!;
    expect(rajesh.lastCheckIn).toBeGreaterThanOrEqual(before);

    // Sita gets a scam call and warns the family; Rajesh sees it, Sita doesn't see her own.
    await act(async () => {
      expect(await B().warnFamily()).toBe("sent");
    });
    await act(() => A().syncNow());
    await act(() => B().syncNow());
    expect(A().data.alerts.map((a) => a.fromName)).toEqual(["Sita"]);
    expect(B().data.alerts).toEqual([]);

    // Rajesh changes the family code; Sita's phone switches by itself, words still match.
    const oldSeed = A().data.circle!.seed;
    await act(() => A().changeFamilyCode());
    expect(A().data.circle!.seed).not.toBe(oldSeed);
    await act(() => B().syncNow());
    expect(B().data.circle!.seed).toBe(A().data.circle!.seed);
    expect(B().lostAccess).toBeNull();

    // A check-in made offline is sent once the phone is back online.
    server.offline = true;
    const offlineAt = Date.now();
    await act(() => B().checkIn());
    expect(B().syncState).toBe("offline");
    server.offline = false;
    await act(() => B().syncNow());
    await act(() => A().syncNow());
    const sita = A().data.members.find((m) => m.name === "Sita")!;
    expect(sita.lastCheckIn).toBeGreaterThanOrEqual(offlineAt);

    // Sita adds a question while offline: it waits on her phone, then reaches Rajesh.
    expect(B().circlePending).toBe(false);
    const added = [...vault, { id: "v2", q: "Our silly word for rain?", a: "Pani puri" }];
    server.offline = true;
    await act(() => B().saveVault(added));
    expect(B().circlePending).toBe(true);
    expect(A().data.vault).toEqual(vault);
    server.offline = false;
    await act(() => B().syncNow());
    expect(B().circlePending).toBe(false);
    await act(() => A().syncNow());
    expect(A().data.vault).toEqual(added);

    // Rajesh removes Sita's phone: the code changes again and her phone is locked out.
    const seedBeforeRemove = A().data.circle!.seed;
    await act(() => A().removeMember(sita.id));
    expect(A().data.circle!.seed).not.toBe(seedBeforeRemove);
    expect(A().data.members.map((m) => m.name)).toEqual(["Rajesh"]);
    await act(() => B().syncNow());
    expect(B().lostAccess).toBe("removed");

    cleanup();
  });

  it("rejects a wrong invite code", async () => {
    localStorage.clear();
    const C = await phone();
    const r = await C().joinRemote("WRONGCODE123");
    expect(r).toEqual({ ok: false, error: "invalid_or_expired" });
    cleanup();
  });
});
