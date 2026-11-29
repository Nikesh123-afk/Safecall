import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { idbDel, idbGet, idbSet } from "./idb";
import { decryptJson, encryptJson, type Blob64 } from "./vault-crypto";
import { generateSeed, inviteCodeFor } from "./safeword";
import { timeAgo, translate, translateList, type Lang } from "./i18n";

export const ROLES = [
  "mother",
  "father",
  "son",
  "daughter",
  "grandmother",
  "grandfather",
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
};
export type VaultItem = { id: string; q: string; a: string };
export type Circle = { seed: string; familyName: string };

type Persisted = { version: 1; circle: Circle | null; members: Member[]; vault: Blob64 | null };
type Data = { circle: Circle | null; members: Member[]; vault: VaultItem[] };

const EMPTY: Data = { circle: null, members: [], vault: [] };
const KEY = "state";
const LANG_KEY = "eg:lang";
export const DEMO_SEED = "sharma01";

/*
 * Demo mode lives in localStorage under these keys, separate from the real family's encrypted
 * IndexedDB data, so it survives reloads and new tabs and never touches real data.
 * The family is fictional, so plain text is fine here.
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

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

const toRole = (r: string): Role => {
  const l = r.trim().toLowerCase();
  return (ROLES as readonly string[]).includes(l) ? (l as Role) : "other";
};

/** Write a fresh Sharma family to localStorage. Check-ins are relative to `now`. */
export function seedDemoStorage(now: number): void {
  const members: StoredMember[] = [
    {
      id: "rajesh",
      name: "Rajesh",
      role: "Son",
      place: "Dubai",
      // Synthetic demo numbers (all-zero subscriber part): a judge tapping "Call" must never
      // ring a real person. Hackathon rule: synthetic examples only.
      phone: "+971500000000",
      lastCheckIn: now - 60 * 60000,
    },
    {
      id: "priya",
      name: "Priya",
      role: "Daughter",
      place: "Kathmandu",
      phone: "+9779800000000",
      lastCheckIn: now - 3 * 3600000,
    },
  ];
  const vault: VaultItem[] = [
    { id: "v1", q: "What was our first dog's name?", a: "Kaalu" },
    { id: "v2", q: "What village is Dadi from?", a: "Nuwakot" },
    { id: "v3", q: "What's our favorite Dashain food?", a: "Sel roti" },
  ];
  localStorage.setItem(DEMO_KEYS.userName, "Sita");
  localStorage.setItem(DEMO_KEYS.userRole, "Mother");
  localStorage.setItem(DEMO_KEYS.userLastCheckIn, String(now - 20 * 60000));
  localStorage.setItem(DEMO_KEYS.familySeed, DEMO_SEED);
  localStorage.setItem(DEMO_KEYS.familyMembers, JSON.stringify(members));
  localStorage.setItem(DEMO_KEYS.vaultQuestions, JSON.stringify(vault));
  localStorage.setItem(DEMO_FLAG, "1");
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
      circle: { seed, familyName: "Sharma" },
      members: [
        {
          id: "me",
          name,
          role: toRole(localStorage.getItem(DEMO_KEYS.userRole) ?? "mother"),
          place: "Kathmandu",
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
    };
  } catch {
    return null;
  }
}

/** Save demo changes (check-ins, vault edits, members) back to the same localStorage keys. */
function writeDemoStorage(d: Data): void {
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
  localStorage.setItem(DEMO_KEYS.familyMembers, JSON.stringify(others));
  localStorage.setItem(DEMO_KEYS.vaultQuestions, JSON.stringify(d.vault));
}

export function clearDemoStorage(): void {
  for (const k of [DEMO_FLAG, ...Object.values(DEMO_KEYS)]) localStorage.removeItem(k);
  sessionStorage.removeItem(DEMO_FLAG); // older builds kept the flag here
}

const isDemo = () => localStorage.getItem(DEMO_FLAG) === "1";

type Store = {
  ready: boolean;
  demo: boolean;
  lang: Lang;
  data: Data;
  me: Member | undefined;
  inviteCode: string;
  now: number;
  installPrompt: (() => Promise<void>) | null;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  tl: (key: string) => string[];
  ago: (ts: number | null) => string;
  setup: (p: {
    name: string;
    role: Role;
    seed: string;
    familyName: string;
    vault: VaultItem[];
  }) => Promise<void>;
  saveVault: (v: VaultItem[]) => Promise<void>;
  checkIn: (memberId?: string) => Promise<void>;
  addMember: (m: Omit<Member, "id" | "lastCheckIn">) => Promise<void>;
  removeMember: (id: string) => Promise<void>;
  startDemo: () => void;
  exitDemo: () => void;
  eraseAll: () => Promise<void>;
  newSeed: () => string;
  newId: () => string;
};

const Ctx = createContext<Store | null>(null);

async function persist(d: Data) {
  const vault = d.circle && d.vault.length ? await encryptJson(d.circle.seed, d.vault) : null;
  const p: Persisted = { version: 1, circle: d.circle, members: d.members, vault };
  await idbSet(KEY, p);
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [demo, setDemo] = useState(false);
  const [lang, setLangState] = useState<Lang>("en");
  const [data, setData] = useState<Data>(EMPTY);
  const [now, setNow] = useState(() => Date.now());
  const [deferred, setDeferred] = useState<{ prompt: () => Promise<void> } | null>(null);
  const dataRef = useRef(data);
  // Seed the demo and the clock together so "1h ago" reads exactly 1h, not 59 min.
  const seedDemo = useCallback(() => {
    const t0 = Date.now();
    seedDemoStorage(t0);
    setNow(t0);
    setData(readDemoStorage() ?? EMPTY);
    setDemo(true);
  }, []);
  dataRef.current = data;

  useEffect(() => {
    const l = localStorage.getItem(LANG_KEY);
    if (l === "en" || l === "ne" || l === "hi") setLangState(l);
    const onBip = (e: Event) => {
      e.preventDefault();
      setDeferred(e as unknown as { prompt: () => Promise<void> });
    };
    window.addEventListener("beforeinstallprompt", onBip);
    const tick = setInterval(() => setNow(Date.now()), 30000);
    (async () => {
      try {
        sessionStorage.removeItem(DEMO_FLAG); // older builds kept the flag here
        if (isDemo()) {
          const d = readDemoStorage();
          if (d) {
            setDemo(true);
            setData(d);
          } else seedDemo(); // damaged demo data: start the demo fresh
          return;
        }
        const p = await idbGet<Persisted>(KEY);
        if (p?.circle) {
          const vault = p.vault ? await decryptJson<VaultItem[]>(p.circle.seed, p.vault) : [];
          setData({ circle: p.circle, members: p.members, vault });
        }
      } catch (err) {
        console.error("SafeCall: could not load saved data", err);
      } finally {
        setReady(true);
      }
    })();
    return () => {
      window.removeEventListener("beforeinstallprompt", onBip);
      clearInterval(tick);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : lang;
  }, [lang]);

  const update = useCallback(async (next: Data) => {
    setData(next);
    if (isDemo()) writeDemoStorage(next);
    else await persist(next);
  }, []);

  const store = useMemo<Store>(() => {
    const t = (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars);
    return {
      ready,
      demo,
      lang,
      data,
      now,
      me: data.members.find((m) => m.isMe),
      inviteCode: data.circle ? inviteCodeFor(data.circle.seed) : "",
      installPrompt: deferred
        ? async () => {
            await deferred.prompt();
            setDeferred(null);
          }
        : null,
      setLang: (l) => {
        setLangState(l);
        localStorage.setItem(LANG_KEY, l);
      },
      t,
      tl: (key) => translateList(lang, key),
      ago: (ts) => timeAgo(lang, ts, now),
      setup: async ({ name, role, seed, familyName, vault }) => {
        clearDemoStorage();
        setDemo(false);
        await update({
          circle: { seed, familyName },
          members: [{ id: uid(), name, role, lastCheckIn: Date.now(), isMe: true }],
          vault,
        });
      },
      saveVault: (vault) => update({ ...dataRef.current, vault }),
      checkIn: (memberId) => {
        const d = dataRef.current;
        return update({
          ...d,
          members: d.members.map((m) =>
            (memberId ? m.id === memberId : m.isMe) ? { ...m, lastCheckIn: Date.now() } : m,
          ),
        });
      },
      addMember: (m) => {
        const d = dataRef.current;
        return update({ ...d, members: [...d.members, { ...m, id: uid(), lastCheckIn: null }] });
      },
      removeMember: (id) => {
        const d = dataRef.current;
        return update({ ...d, members: d.members.filter((m) => m.id !== id || m.isMe) });
      },
      startDemo: seedDemo,
      exitDemo: () => {
        clearDemoStorage();
        setDemo(false);
        setData(EMPTY);
        idbGet<Persisted>(KEY)
          .then(async (p) => {
            if (p?.circle) {
              const vault = p.vault ? await decryptJson<VaultItem[]>(p.circle.seed, p.vault) : [];
              setData({ circle: p.circle, members: p.members, vault });
            }
          })
          .catch(() => undefined);
      },
      eraseAll: async () => {
        clearDemoStorage();
        await idbDel(KEY);
        setDemo(false);
        setData(EMPTY);
      },
      newSeed: generateSeed,
      newId: uid,
    };
  }, [ready, demo, lang, data, now, deferred, update, seedDemo]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}
