/*
 * Two phones, one family, against an in-memory stand-in for the Supabase server.
 * Checks the app's sync logic end to end: create, invite, join, check-ins, "Warn my family",
 * "Change family code", removing a member, and catching up after being offline.
 * Also the optional account: its family backup, and getting the family back on a new phone.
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

vi.mock("@/features/family/sync", () => {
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

/*
 * Stand-in for the account server (account.ts): email → password and the family backup.
 * Shares one localStorage between "phones", like the tests above, so the logged-in email lives
 * in a variable that the test resets when it switches phones.
 */
const accounts = vi.hoisted(() => ({
  users: new Map<
    string,
    {
      password: string;
      backup: { circleId: string; memberId: string; seed: string; keyVersion: number } | null;
    }
  >(),
  current: null as string | null,
}));

vi.mock("@/features/family/account", () => {
  const ok = (email: string) => {
    const b = accounts.users.get(email)!.backup;
    return {
      ok: true,
      email,
      memberships: b ? [{ circleId: b.circleId, memberId: b.memberId }] : [],
      backup: b,
    };
  };
  return {
    accountEmail: () => accounts.current,
    accountKey: () => (accounts.current ? "KEY" : null),
    createAccount: async (email: string, password: string) => {
      if (accounts.users.has(email)) return { ok: false, error: "exists" };
      accounts.users.set(email, { password, backup: null });
      accounts.current = email;
      return ok(email);
    },
    logIn: async (email: string, password: string) => {
      if (accounts.users.get(email)?.password !== password)
        return { ok: false, error: "bad_login" };
      accounts.current = email;
      return ok(email);
    },
    logOut: async () => {
      accounts.current = null;
    },
    saveBackup: async (b: {
      circleId: string;
      memberId: string;
      seed: string;
      keyVersion: number;
    }) => {
      accounts.users.get(accounts.current!)!.backup = b;
    },
  };
});

// Imported after the mocks are registered.
const { StoreProvider, useStore } = await import("@/features/family/store");
const { generateSeed, safewordFor } = await import("@/features/security/safeword");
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

const vault = [{ id: "v1", q: "What did Grandpa name the old radio?", a: "Captain Crackle" }];

beforeAll(() => localStorage.clear());
afterEach(() => {
  server.offline = false;
});

describe("family sync between two phones", () => {
  it("works end to end", async () => {
    // Phone A: Jake creates the circle.
    const A = await phone();
    await act(() =>
      A().setup({ name: "Jake", role: "son", seed: generateSeed(), familyName: "Carter", vault }),
    );
    expect(A().synced).toBe(true);
    const inv = await A().createInvite();

    // Phone B: Linda joins with the invite. (Empty storage first: each phone has its own.)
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
        name: "Linda",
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
    ).toEqual(["Jake", "Linda"]);
    expect(
      B()
        .data.members.map((m) => m.name)
        .sort(),
    ).toEqual(["Jake", "Linda"]);
    expect(safewordFor(B().data.circle!.seed)).toBe(safewordFor(A().data.circle!.seed));
    expect(B().data.vault).toEqual(vault);

    // Jake checks in in London; Linda's phone shows it.
    const before = Date.now();
    await act(() => A().checkIn());
    await act(() => B().syncNow());
    const jake = B().data.members.find((m) => m.name === "Jake")!;
    expect(jake.lastCheckIn).toBeGreaterThanOrEqual(before);

    // Linda gets a scam call and warns the family; Jake sees it, Linda doesn't see her own.
    await act(async () => {
      expect(await B().warnFamily()).toBe("sent");
    });
    await act(() => A().syncNow());
    await act(() => B().syncNow());
    expect(A().data.alerts.map((a) => a.fromName)).toEqual(["Linda"]);
    expect(B().data.alerts).toEqual([]);

    // Jake changes the family code; Linda's phone switches by itself, words still match.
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
    const linda = A().data.members.find((m) => m.name === "Linda")!;
    expect(linda.lastCheckIn).toBeGreaterThanOrEqual(offlineAt);

    // Linda adds a question while offline: it waits on her phone, then reaches Jake.
    expect(B().circlePending).toBe(false);
    const added = [...vault, { id: "v2", q: "Our silly word for rain?", a: "Sky soup" }];
    server.offline = true;
    await act(() => B().saveVault(added));
    expect(B().circlePending).toBe(true);
    expect(A().data.vault).toEqual(vault);
    server.offline = false;
    await act(() => B().syncNow());
    expect(B().circlePending).toBe(false);
    await act(() => A().syncNow());
    expect(A().data.vault).toEqual(added);

    // Jake removes Linda's phone: the code changes again and her phone is locked out.
    const seedBeforeRemove = A().data.circle!.seed;
    await act(() => A().removeMember(linda.id));
    expect(A().data.circle!.seed).not.toBe(seedBeforeRemove);
    expect(A().data.members.map((m) => m.name)).toEqual(["Jake"]);
    await act(() => B().syncNow());
    expect(B().lostAccess).toBe("removed");

    cleanup();
  });

  it("gets the family back on a new phone with an account", async () => {
    localStorage.clear();
    accounts.current = null;
    const A = await phone();
    await act(() =>
      A().setup({ name: "Jake", role: "son", seed: generateSeed(), familyName: "Carter", vault }),
    );
    // Jake creates an account; the next sync saves the family key to it.
    await act(async () => {
      expect(await A().createAccount("jake@example.com", "correct horse")).toBeNull();
    });
    expect(A().account).toBe("jake@example.com");
    await act(() => A().syncNow());
    const seed = A().data.circle!.seed;
    expect(accounts.users.get("jake@example.com")!.backup?.seed).toBe(seed);

    // The same email cannot sign up twice.
    expect(await A().createAccount("jake@example.com", "another one")).toBe("exists");

    // Jake loses his phone. On a new phone, a wrong password changes nothing...
    cleanup();
    localStorage.clear();
    accounts.current = null;
    const B = await phone();
    expect(B().data.circle).toBeNull();
    expect(await B().logIn("jake@example.com", "wrong password")).toEqual({ error: "bad_login" });
    expect(B().data.circle).toBeNull();

    // ...and the right one brings back the family, its questions and the same daily word.
    let r!: Awaited<ReturnType<Store["logIn"]>>;
    await act(async () => {
      r = await B().logIn("jake@example.com", "correct horse");
    });
    expect(r).toEqual({ outcome: "restored" });
    expect(B().data.circle!.seed).toBe(seed);
    expect(B().data.circle!.familyName).toBe("Carter");
    expect(B().me?.name).toBe("Jake");
    expect(B().data.vault).toEqual(vault);
    expect(safewordFor(B().data.circle!.seed)).toBe(safewordFor(seed));

    // Logging out removes the family from this phone (the account keeps it).
    await act(() => B().logOut());
    expect(B().account).toBeNull();
    expect(B().data.circle).toBeNull();
    expect(accounts.users.get("jake@example.com")!.backup?.seed).toBe(seed);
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
