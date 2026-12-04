/** The family's data as the app works with it (decrypted, in memory). */

export const ROLES = [
  "mother",
  "father",
  "son",
  "daughter",
  "grandmother",
  "grandfather",
  "grandson",
  "granddaughter",
  "brother",
  "sister",
  "other",
] as const;
export type Role = (typeof ROLES)[number];
export type Member = {
  id: string;
  name: string;
  role: Role;
  place?: string;
  phone?: string;
  lastCheckIn: number | null;
  isMe?: boolean;
  /** Has SafeCall on their own phone and syncs (false: a contact added by hand). */
  app?: boolean;
};
export type VaultItem = { id: string; q: string; a: string };
export type Remote = { circleId: string; memberId: string; keyVersion: number; prevSeed?: string };
export type Circle = { seed: string; familyName: string; remote?: Remote };
export type FamilyAlert = { id: string; fromName: string; at: number };

/** Everything the app knows about the family, as held in memory. */
export type Data = {
  circle: Circle | null;
  members: Member[];
  vault: VaultItem[];
  marks: Record<string, number>;
  alerts: FamilyAlert[];
};

/** A role typed by hand or from old data: known roles pass through, anything else is "other". */
export const toRole = (r: string): Role => {
  const l = r.trim().toLowerCase();
  return (ROLES as readonly string[]).includes(l) ? (l as Role) : "other";
};

/** Where supabase-js keeps this phone's sign-in (anonymous or an account). */
export const AUTH_STORAGE_KEY = "eg:auth";
