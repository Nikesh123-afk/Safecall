/*
 * Encrypted family sync through Supabase. Turned on by VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY at build time; without them SafeCall runs fully offline, each phone on
 * its own, exactly as before.
 *
 * The server never sees the family key. Everything below is locked on the phone with a key
 * derived from it (vault-crypto.ts) before it is sent. The daily word is never sent at all.
 * Schema and access rules: supabase/migrations/001_init.sql.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { lock, unlock } from "@/features/security/vault-crypto";
import { randomChars, normalizeSeed } from "@/features/security/safeword";
import { sha256, toHex, utf8 } from "@/features/security/sha256";
import { AUTH_STORAGE_KEY } from "./types";

const URL_ = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
const ANON = import.meta.env["VITE_SUPABASE_ANON_KEY"] as string | undefined;

export const syncEnabled = Boolean(URL_ && ANON);

export type Profile = { name: string; role: string; place?: string; phone?: string };
export type Contact = Profile & { id: string; lastCheckIn: number | null };
export type VaultItem = { id: string; q: string; a: string };
/** Shared by the whole circle, locked as one blob in circles.data_locked. */
export type CircleData = {
  familyName: string;
  vault: VaultItem[];
  contacts: Contact[];
  /** "I spoke to them — mark safe", by member id. */
  marks: Record<string, number>;
};
export type RemoteMember = {
  id: string;
  profile: Profile | null;
  lastCheckIn: number | null;
};
export type RemoteAlert = { id: string; fromId: string; fromName: string; at: number };
export type Pulled = {
  keyVersion: number;
  rekeyLocked: string | null;
  data: CircleData | null;
  members: RemoteMember[];
  alerts: RemoteAlert[];
};

/** Thrown when this phone is no longer in the circle (removed, or the circle is gone). */
export class NotInCircle extends Error {}
/** Join errors the app shows as their own messages. */
export type JoinError = "invalid_or_expired" | "rate_limited" | "network";

let client: Promise<SupabaseClient> | null = null;
let session: Promise<void> | null = null;

/** The Supabase client as it is: signed in with an account, anonymously, or not at all. */
export function authClient(): Promise<SupabaseClient> {
  if (!syncEnabled) throw new Error("sync is off");
  client ??= (async () => {
    const { createClient } = await import("@supabase/supabase-js");
    return createClient(URL_!, ANON!, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: AUTH_STORAGE_KEY },
    });
  })();
  client.catch(() => (client = null));
  return client;
}

/** After logging in or out: check the sign-in again on the next call to db(). */
export function resetSession() {
  session = null;
}

/**
 * The Supabase client, signed in. Without an account, each phone signs in anonymously and gets
 * its own id, with no login screen; an account (account.ts) is optional.
 */
async function db(): Promise<SupabaseClient> {
  const c = await authClient();
  session ??= (async () => {
    const { data } = await c.auth.getSession();
    if (!data.session) {
      const { error } = await c.auth.signInAnonymously();
      if (error) throw error;
    }
  })();
  try {
    await session;
  } catch (err) {
    session = null;
    throw err;
  }
  return c;
}

const dataSalt = (circleId: string) => `safecall-circle:${circleId}`;
const inviteSalt = (circleId: string) => `safecall-invite:${circleId}`;
const ts = (s: string | null) => (s ? Date.parse(s) : null);
const iso = (n: number | null) => (n === null ? null : new Date(n).toISOString());

async function tryUnlock<T>(secrets: string[], blob: string | null, salt: string) {
  if (!blob) return null;
  for (const s of secrets) {
    try {
      return await unlock<T>(s, blob, salt);
    } catch {
      /* try the next key (after a family code change, rows are re-locked one by one) */
    }
  }
  return null;
}

/** Create the circle on the server with this phone as its first member. */
export async function createCircle(seed: string, data: CircleData, me: Profile, checkIn: number) {
  const c = await db();
  const { data: row, error } = await c.from("circles").insert({}).select("id").single();
  if (error) throw error;
  const circleId = row.id as string;
  const [dataLocked, profileLocked] = await Promise.all([
    lock(seed, data, dataSalt(circleId)),
    lock(seed, me, dataSalt(circleId)),
  ]);
  const { error: e2 } = await c
    .from("circles")
    .update({ data_locked: dataLocked })
    .eq("id", circleId);
  if (e2) throw e2;
  const { data: m, error: e3 } = await c
    .from("members")
    .insert({ circle_id: circleId, profile_locked: profileLocked, last_checkin_at: iso(checkIn) })
    .select("id")
    .single();
  if (e3) throw e3;
  return { circleId, memberId: m.id as string, keyVersion: 1 };
}

const hashCode = (code: string) => toHex(sha256(utf8(`safecall-invite:${normalizeSeed(code)}`)));

/**
 * A new invite: 12 random characters (about 59 bits, far too many to guess), valid for
 * 10 minutes and for one phone. It unlocks the family key, which the server only holds locked.
 */
export async function createInvite(circleId: string, seed: string) {
  const c = await db();
  const code = randomChars(12);
  const expiresAt = Date.now() + 10 * 60000;
  await c.from("invites").delete().eq("circle_id", circleId);
  const { error } = await c.from("invites").insert({
    circle_id: circleId,
    code_hash: hashCode(code),
    family_code_locked: await lock(code, normalizeSeed(seed), inviteSalt(circleId)),
    expires_at: new Date(expiresAt).toISOString(),
  });
  if (error) throw error;
  return { code, expiresAt };
}

export async function joinWithInvite(
  code: string,
): Promise<
  { ok: true; circleId: string; memberId: string; seed: string } | { ok: false; error: JoinError }
> {
  let c: SupabaseClient;
  try {
    c = await db();
  } catch {
    return { ok: false, error: "network" };
  }
  const { data, error } = await c.rpc("join_circle", { p_code_hash: hashCode(code) });
  if (error) {
    if (error.message.includes("rate_limited")) return { ok: false, error: "rate_limited" };
    if (error.message.includes("invalid_or_expired"))
      return { ok: false, error: "invalid_or_expired" };
    return { ok: false, error: "network" };
  }
  const row = (Array.isArray(data) ? data[0] : data) as
    { circle_id: string; member_id: string; family_code_locked: string } | undefined;
  if (!row) return { ok: false, error: "invalid_or_expired" };
  const seed = await unlock<string>(code, row.family_code_locked, inviteSalt(row.circle_id));
  return { ok: true, circleId: row.circle_id, memberId: row.member_id, seed };
}

/** Everything this phone may read about its circle, unlocked. */
export async function pull(circleId: string, seeds: string[]): Promise<Pulled> {
  const c = await db();
  const [circle, members, alerts] = await Promise.all([
    c
      .from("circles")
      .select("data_locked,key_version,rekey_locked")
      .eq("id", circleId)
      .maybeSingle(),
    c.from("members").select("id,profile_locked,last_checkin_at").eq("circle_id", circleId),
    c
      .from("alerts")
      .select("id,message_locked,created_at")
      .eq("circle_id", circleId)
      .gt("created_at", new Date(Date.now() - 86400000).toISOString())
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  if (circle.error || members.error) throw circle.error ?? members.error;
  if (!circle.data) throw new NotInCircle();
  const salt = dataSalt(circleId);
  const remote = circle.data as {
    data_locked: string | null;
    key_version: number;
    rekey_locked: string | null;
  };
  return {
    keyVersion: remote.key_version,
    rekeyLocked: remote.rekey_locked,
    data: await tryUnlock<CircleData>(seeds, remote.data_locked, salt),
    members: await Promise.all(
      (members.data ?? []).map(async (m) => ({
        id: m.id as string,
        profile: await tryUnlock<Profile>(seeds, m.profile_locked as string | null, salt),
        lastCheckIn: ts(m.last_checkin_at as string | null),
      })),
    ),
    alerts: (
      await Promise.all(
        (alerts.data ?? []).map(async (a) => {
          const msg = await tryUnlock<{ fromId: string; fromName: string }>(
            seeds,
            a.message_locked as string,
            salt,
          );
          return msg
            ? { id: a.id as string, ...msg, at: Date.parse(a.created_at as string) }
            : null;
        }),
      )
    ).filter((a): a is RemoteAlert => a !== null),
  };
}

export async function pushCircle(circleId: string, seed: string, data: CircleData) {
  const c = await db();
  const { error } = await c
    .from("circles")
    .update({
      data_locked: await lock(seed, data, dataSalt(circleId)),
      updated_at: new Date().toISOString(),
    })
    .eq("id", circleId);
  if (error) throw error;
}

export async function pushMe(
  circleId: string,
  memberId: string,
  seed: string,
  me: Profile,
  lastCheckIn: number | null,
) {
  const c = await db();
  const { data, error } = await c
    .from("members")
    .update({
      profile_locked: await lock(seed, me, dataSalt(circleId)),
      last_checkin_at: iso(lastCheckIn),
    })
    .eq("id", memberId)
    .select("id");
  if (error) throw error;
  if (!data?.length) throw new NotInCircle();
}

/** "Warn my family": a locked alert every other phone in the circle shows on Home. */
export async function sendAlert(circleId: string, seed: string, fromId: string, fromName: string) {
  const c = await db();
  const { error } = await c.from("alerts").insert({
    circle_id: circleId,
    message_locked: await lock(seed, { fromId, fromName }, dataSalt(circleId)),
  });
  if (error) throw error;
}

export async function removeRemoteMember(memberId: string) {
  const c = await db();
  const { error } = await c.from("members").delete().eq("id", memberId);
  if (error) throw error;
}

/**
 * Change the family code. The new key is locked with the old one and left on the circle row,
 * which only current members can read, so every remaining phone switches on its next sync.
 * A removed member, or anyone who only copied the old key, cannot read the row and is locked out.
 */
export async function rotateKey(
  circleId: string,
  oldSeed: string,
  newSeed: string,
  keyVersion: number,
  data: CircleData,
) {
  const c = await db();
  const salt = dataSalt(circleId);
  const { error } = await c
    .from("circles")
    .update({
      data_locked: await lock(newSeed, data, salt),
      rekey_locked: await lock(oldSeed, newSeed, salt),
      key_version: keyVersion + 1,
      updated_at: new Date().toISOString(),
    })
    .eq("id", circleId);
  if (error) throw error;
  await c.from("invites").delete().eq("circle_id", circleId);
  return keyVersion + 1;
}

/** After someone else changed the family code: the new key, or null if we can't unlock it. */
export async function adoptNewKey(circleId: string, seeds: string[], rekeyLocked: string | null) {
  return tryUnlock<string>(seeds, rekeyLocked, dataSalt(circleId));
}

/** Leave the circle (used by "Erase all my data"). Best effort: works only when online. */
export async function leave(memberId: string) {
  try {
    await removeRemoteMember(memberId);
    const c = await db();
    // With an account: its family backup goes too (no-op for an anonymous phone).
    const { data } = await c.auth.getUser();
    if (data.user) await c.from("account_backups").delete().eq("user_id", data.user.id);
    await c.auth.signOut();
    resetSession();
  } catch {
    /* offline: the local data is erased anyway */
  }
}

/** Live updates for one circle. Returns a function that stops them. */
export function subscribe(circleId: string, onChange: () => void): () => void {
  let stop = () => {};
  let cancelled = false;
  void db()
    .then((c) => {
      if (cancelled) return;
      const ch = c
        .channel(`circle-${circleId}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "members", filter: `circle_id=eq.${circleId}` },
          onChange,
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "alerts",
            filter: `circle_id=eq.${circleId}`,
          },
          onChange,
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "circles", filter: `id=eq.${circleId}` },
          onChange,
        )
        .subscribe();
      stop = () => void c.removeChannel(ch);
    })
    .catch(() => undefined);
  return () => {
    cancelled = true;
    stop();
  };
}
