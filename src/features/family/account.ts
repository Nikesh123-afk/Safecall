/*
 * Optional SafeCall account: email + password, so a family can be restored on a new phone.
 * Needs family sync (Supabase); without an account every phone stays anonymous, as before.
 * Server side: supabase/migrations/002_accounts.sql.
 *
 * Signing up or logging in moves this phone's anonymous membership onto the account, through a
 * one-time token (start_transfer before switching, finish_transfer after).
 *
 * The family key never reaches the server readable. The backup row holds it locked with a random
 * account key, kept on this phone; the account key is stored locked with a secret derived from
 * the password, so a new phone can open it after logging in.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { lock, unlock } from "@/features/security/vault-crypto";
import { randomChars } from "@/features/security/safeword";
import { sha256, toHex, utf8 } from "@/features/security/sha256";
import { authClient, resetSession } from "./sync";
import { AUTH_STORAGE_KEY } from "./types";

const ACCOUNT_KEY = "eg:accountKey";
const TRANSFER_KEY = "eg:transfer";

export type AccountError =
  "exists" | "bad_login" | "weak_password" | "bad_email" | "confirm_email" | "network";
export type Membership = { circleId: string; memberId: string };
export type Backup = { circleId: string; memberId: string; seed: string; keyVersion: number };
export type AccountResult =
  | { ok: true; email: string; memberships: Membership[]; backup: Backup | null }
  | { ok: false; error: AccountError };

/** The account's email if this phone is logged in (read locally, no network); else null. */
export function accountEmail(): string | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as { user?: { email?: string; is_anonymous?: boolean } };
    return s.user && !s.user.is_anonymous && s.user.email ? s.user.email : null;
  } catch {
    return null;
  }
}

/** The account key on this phone, used to keep the family backup up to date. */
export const accountKey = () => localStorage.getItem(ACCOUNT_KEY);

// The password is hashed first: the locking helper upper-cases secrets (made for family keys).
const passwordSecret = (pw: string) => toHex(sha256(utf8(`safecall-password:${pw}`)));
const saltFor = (userId: string) => `safecall-account:${userId}`;

function errorOf(e: { message?: string; code?: string | undefined }): AccountError {
  const m = (e.message ?? "").toLowerCase();
  const code = e.code ?? "";
  if (code === "user_already_exists" || code === "email_exists" || m.includes("already registered"))
    return "exists";
  if (code === "invalid_credentials" || m.includes("invalid login")) return "bad_login";
  if (code === "weak_password" || m.includes("password should")) return "weak_password";
  if (code === "email_not_confirmed" || m.includes("not confirmed")) return "confirm_email";
  if (code === "email_address_invalid" || (m.includes("email") && m.includes("invalid")))
    return "bad_email";
  return "network";
}

/** While still anonymous: leave a one-time token so the account can take over this phone's family. */
async function startTransfer(c: SupabaseClient) {
  const { data } = await c.auth.getSession();
  if (!data.session?.user.is_anonymous) return;
  const token = randomChars(32);
  const { error } = await c.rpc("start_transfer", { p_token_hash: toHex(sha256(utf8(token))) });
  if (error) throw error;
  localStorage.setItem(TRANSFER_KEY, token);
}

/** Once logged in: take over the anonymous memberships; returns every circle the account is in. */
async function finishTransfer(c: SupabaseClient): Promise<Membership[]> {
  const { data, error } = await c.rpc("finish_transfer", {
    p_token: localStorage.getItem(TRANSFER_KEY) ?? "",
  });
  if (error) throw error;
  localStorage.removeItem(TRANSFER_KEY);
  return ((data ?? []) as { circle_id: string; member_id: string }[]).map((r) => ({
    circleId: r.circle_id,
    memberId: r.member_id,
  }));
}

/** Open the account key with the password, or make one for a new account. */
async function openAccountKey(c: SupabaseClient, userId: string, password: string) {
  const { data, error } = await c
    .from("account_backups")
    .select("key_locked")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (data) {
    try {
      return await unlock<string>(
        passwordSecret(password),
        data.key_locked as string,
        saltFor(userId),
      );
    } catch {
      /* locked with an older password: start a fresh backup below */
    }
  }
  const key = randomChars(24);
  const { error: e2 } = await c.from("account_backups").upsert({
    user_id: userId,
    key_locked: await lock(passwordSecret(password), key, saltFor(userId)),
    circle_id: null,
    member_id: null,
    seed_locked: null,
    key_version: null,
  });
  if (e2) throw e2;
  return key;
}

async function readBackup(c: SupabaseClient, userId: string, key: string): Promise<Backup | null> {
  const { data, error } = await c
    .from("account_backups")
    .select("circle_id,member_id,seed_locked,key_version")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data?.circle_id || !data.seed_locked) return null;
  try {
    return {
      circleId: data.circle_id as string,
      memberId: data.member_id as string,
      seed: await unlock<string>(key, data.seed_locked as string, saltFor(userId)),
      keyVersion: (data.key_version as number | null) ?? 1,
    };
  } catch {
    return null;
  }
}

async function afterSignIn(c: SupabaseClient, password: string): Promise<AccountResult> {
  resetSession();
  const { data } = await c.auth.getSession();
  const user = data.session?.user;
  if (!user) return { ok: false, error: "network" };
  const memberships = await finishTransfer(c);
  const key = await openAccountKey(c, user.id, password);
  localStorage.setItem(ACCOUNT_KEY, key);
  return {
    ok: true,
    email: user.email ?? "",
    memberships,
    backup: await readBackup(c, user.id, key),
  };
}

export async function createAccount(email: string, password: string): Promise<AccountResult> {
  try {
    const c = await authClient();
    await startTransfer(c);
    const { data, error } = await c.auth.signUp({ email, password });
    if (error) return { ok: false, error: errorOf(error) };
    // "Confirm email" is on in Supabase: the token waits on this phone for the first log-in.
    if (!data.session) return { ok: false, error: "confirm_email" };
    return await afterSignIn(c, password);
  } catch {
    return { ok: false, error: "network" };
  }
}

export async function logIn(email: string, password: string): Promise<AccountResult> {
  try {
    const c = await authClient();
    await startTransfer(c);
    const { error } = await c.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: errorOf(error) };
    return await afterSignIn(c, password);
  } catch {
    return { ok: false, error: "network" };
  }
}

/** Log out on this phone only. The next sync call signs in anonymously again. */
export async function logOut() {
  localStorage.removeItem(ACCOUNT_KEY);
  localStorage.removeItem(TRANSFER_KEY);
  try {
    const c = await authClient();
    await c.auth.signOut({ scope: "local" });
  } catch {
    /* offline or sync off: removing the saved sign-in below is enough */
  }
  localStorage.removeItem(AUTH_STORAGE_KEY);
  resetSession();
}

/** Keep the account's family backup in step with this phone (new circle, new family code). */
export async function saveBackup(b: Backup) {
  const key = accountKey();
  if (!key) return;
  const c = await authClient();
  const { data } = await c.auth.getSession();
  const user = data.session?.user;
  if (!user || user.is_anonymous) return;
  const { error } = await c
    .from("account_backups")
    .update({
      circle_id: b.circleId,
      member_id: b.memberId,
      seed_locked: await lock(key, b.seed, saltFor(user.id)),
      key_version: b.keyVersion,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", user.id);
  if (error) throw error;
}
