import { toRole, type Data, type VaultItem } from "./types";

export const DEMO_SEED = "carter01";

/*
 * The demo family lives in localStorage under these keys, separate from the real family's
 * encrypted IndexedDB data, so it never touches real data. The "demo on" flag is per tab
 * (sessionStorage): the demo survives reloads, but opening the link fresh shows the real app.
 * The family is fictional, so plain text is fine here. Demo mode never syncs.
 */
export const DEMO_FLAG = "eg:demo";
export const DEMO_KEYS = {
  userName: "userName",
  userRole: "userRole",
  userLastCheckIn: "userLastCheckIn",
  familySeed: "familySeed",
  familyMembers: "familyMembers",
  vaultQuestions: "vaultQuestions",
} as const;
type StoredMember = {
  id?: string;
  name: string;
  role: string;
  place?: string;
  phone?: string;
  lastCheckIn: number | null;
};

/** Write a fresh Carter family to localStorage. Check-ins are relative to `now`. */
export function seedDemoStorage(now: number): void {
  const members: StoredMember[] = [
    {
      id: "jake",
      name: "Jake",
      role: "Grandson",
      place: "London",
      // Synthetic demo numbers from the ranges set aside for TV and films (UK 07700 900xxx,
      // US 555-01xx): a judge tapping "Call" must never ring a real person. Hackathon rule:
      // synthetic examples only.
      phone: "+447700900000",
      lastCheckIn: now - 60 * 60000,
    },
    {
      id: "emily",
      name: "Emily",
      role: "Daughter",
      place: "Chicago",
      phone: "+13125550100",
      lastCheckIn: now - 3 * 3600000,
    },
  ];
  // Made-up answers, as SafeCall recommends: a real pet's name or a home village is often
  // on Facebook, a family joke is not.
  const vault: VaultItem[] = [
    { id: "v1", q: "What did Grandpa name the old radio?", a: "Captain Crackle" },
    { id: "v2", q: "What do we call the squirrel on the porch?", a: "Sir Nibbles" },
    { id: "v3", q: "What is our silly word for rain?", a: "Sky soup" },
  ];
  localStorage.setItem(DEMO_KEYS.userName, "Linda");
  localStorage.setItem(DEMO_KEYS.userRole, "Grandmother");
  localStorage.setItem(DEMO_KEYS.userLastCheckIn, String(now - 20 * 60000));
  localStorage.setItem(DEMO_KEYS.familySeed, DEMO_SEED);
  localStorage.setItem(DEMO_KEYS.familyMembers, JSON.stringify(members));
  localStorage.setItem(DEMO_KEYS.vaultQuestions, JSON.stringify(vault));
  sessionStorage.setItem(DEMO_FLAG, "1");
}

/** Read the demo family back from localStorage; null if missing or damaged. */
export function readDemoStorage(): Data | null {
  try {
    const name = localStorage.getItem(DEMO_KEYS.userName);
    const seed = localStorage.getItem(DEMO_KEYS.familySeed);
    const members = JSON.parse(localStorage.getItem(DEMO_KEYS.familyMembers) ?? "null") as
      StoredMember[] | null;
    const vault = JSON.parse(localStorage.getItem(DEMO_KEYS.vaultQuestions) ?? "null") as
      VaultItem[] | null;
    if (!name || !seed || !Array.isArray(members) || !Array.isArray(vault)) return null;
    const meCheckIn = Number(localStorage.getItem(DEMO_KEYS.userLastCheckIn));
    return {
      circle: { seed, familyName: "Carter" },
      members: [
        {
          id: "me",
          name,
          role: toRole(localStorage.getItem(DEMO_KEYS.userRole) ?? "grandmother"),
          place: "Ohio",
          lastCheckIn: Number.isFinite(meCheckIn) && meCheckIn > 0 ? meCheckIn : null,
          isMe: true,
        },
        ...members.map((m, i) => ({
          id: m.id ?? `m${i}`,
          name: String(m.name),
          role: toRole(String(m.role)),
          lastCheckIn: typeof m.lastCheckIn === "number" ? m.lastCheckIn : null,
          ...(m.place ? { place: m.place } : {}),
          ...(m.phone ? { phone: m.phone } : {}),
        })),
      ],
      vault: vault.map((v, i) => ({ id: v.id ?? `v${i}`, q: String(v.q), a: String(v.a) })),
      marks: {},
      alerts: [],
    };
  } catch {
    return null;
  }
}

/** Save demo changes (check-ins, vault edits, members) back to the same localStorage keys. */
export function writeDemoStorage(d: Data): void {
  const me = d.members.find((m) => m.isMe);
  if (me) {
    localStorage.setItem(DEMO_KEYS.userName, me.name);
    localStorage.setItem(DEMO_KEYS.userRole, me.role);
    localStorage.setItem(DEMO_KEYS.userLastCheckIn, String(me.lastCheckIn ?? ""));
  }
  const others: StoredMember[] = d.members
    .filter((m) => !m.isMe)
    .map(({ id, name, role, place, phone, lastCheckIn }) => ({
      id,
      name,
      role,
      lastCheckIn,
      ...(place ? { place } : {}),
      ...(phone ? { phone } : {}),
    }));
  if (d.circle) localStorage.setItem(DEMO_KEYS.familySeed, d.circle.seed);
  localStorage.setItem(DEMO_KEYS.familyMembers, JSON.stringify(others));
  localStorage.setItem(DEMO_KEYS.vaultQuestions, JSON.stringify(d.vault));
}

export function clearDemoStorage(): void {
  for (const k of [DEMO_FLAG, ...Object.values(DEMO_KEYS)]) localStorage.removeItem(k);
  sessionStorage.removeItem(DEMO_FLAG);
}

/** Whether this tab is showing the demo family. */
export const isDemo = () => sessionStorage.getItem(DEMO_FLAG) === "1";
