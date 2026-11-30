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
import { generateSeed, inviteCodeFor, normalizeSeed } from "./safeword";
import { timeAgo, translate, translateList, type Lang } from "./i18n";
import * as sync from "./sync";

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
type Remote = { circleId: string; memberId: string; keyVersion: number; prevSeed?: string };
export type Circle = { seed: string; familyName: string; remote?: Remote };
export type FamilyAlert = { id: string; fromName: string; at: number };

type Persisted = {
  version: 1;
  circle: Circle | null;
  members: Member[];
  vault: Blob64 | null;
  marks?: Record<string, number>;
  alerts?: FamilyAlert[];
  pendingMe?: boolean;
  pendingCircle?: boolean;
};
type Data = {
  circle: Circle | null;
  members: Member[];
  vault: VaultItem[];
  marks: Record<string, number>;
  alerts: FamilyAlert[];
};

const EMPTY: Data = { circle: null, members: [], vault: [], marks: {}, alerts: [] };
const KEY = "state";
const LANG_KEY = "eg:lang";
const REMINDER_KEY = "eg:reminder";
const REMINDED_KEY = "eg:reminded";
const DISMISSED_KEY = "eg:dismissedAlerts";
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

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

const toRole = (r: string): Role => {
  const l = r.trim().toLowerCase();
  return (ROLES as readonly string[]).includes(l) ? (l as Role) : "other";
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
  if (d.circle) localStorage.setItem(DEMO_KEYS.familySeed, d.circle.seed);
  localStorage.setItem(DEMO_KEYS.familyMembers, JSON.stringify(others));
  localStorage.setItem(DEMO_KEYS.vaultQuestions, JSON.stringify(d.vault));
}

export function clearDemoStorage(): void {
  for (const k of [DEMO_FLAG, ...Object.values(DEMO_KEYS)]) localStorage.removeItem(k);
  sessionStorage.removeItem(DEMO_FLAG);
}

const isDemo = () => sessionStorage.getItem(DEMO_FLAG) === "1";

const profileOf = (m: Member): sync.Profile => ({
  name: m.name,
  role: m.role,
  ...(m.place ? { place: m.place } : {}),
  ...(m.phone ? { phone: m.phone } : {}),
});

/** What the whole circle shares: family name, questions, hand-added contacts, "mark safe". */
const circleData = (d: Data): sync.CircleData => ({
  familyName: d.circle?.familyName ?? "",
  vault: d.vault,
  contacts: d.members
    .filter((m) => !m.isMe && !m.app)
    .map((m) => ({ ...profileOf(m), id: m.id, lastCheckIn: m.lastCheckIn })),
  marks: d.marks,
});

/** Combine what the server sent with this phone's own data. */
function merge(prev: Data, p: sync.Pulled, remote: Remote, seed: string): Data {
  const me = prev.members.find((m) => m.isMe);
  const mine = p.members.find((m) => m.id === remote.memberId);
  if (!mine) throw new sync.NotInCircle();
  const marks = p.data?.marks ?? prev.marks;
  const latest = (...xs: (number | null | undefined)[]) => {
    const v = xs.filter((x): x is number => typeof x === "number");
    return v.length ? Math.max(...v) : null;
  };
  const appMembers: Member[] = p.members
    .filter((m) => m.profile || m.id === remote.memberId)
    .map((m) => {
      const isMe = m.id === remote.memberId;
      const prof = (isMe && me ? profileOf(me) : m.profile)!;
      return {
        id: m.id,
        name: prof.name,
        role: toRole(prof.role),
        ...(prof.place ? { place: prof.place } : {}),
        ...(prof.phone ? { phone: prof.phone } : {}),
        lastCheckIn: latest(m.lastCheckIn, marks[m.id], isMe ? me?.lastCheckIn : null),
        app: true,
        ...(isMe ? { isMe: true } : {}),
      };
    });
  const contacts: Member[] = (p.data?.contacts ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    role: toRole(c.role),
    ...(c.place ? { place: c.place } : {}),
    ...(c.phone ? { phone: c.phone } : {}),
    lastCheckIn: c.lastCheckIn,
  }));
  return {
    circle: { seed, familyName: p.data?.familyName ?? prev.circle?.familyName ?? "", remote },
    members: [...appMembers, ...contacts],
    vault: p.data?.vault ?? prev.vault,
    marks,
    alerts: p.alerts
      .filter((a) => a.fromId !== remote.memberId)
      .map(({ id, fromName, at }) => ({ id, fromName, at })),
  };
}

export type JoinResult =
  | { ok: true; circleId: string; memberId: string; seed: string; data: sync.CircleData | null }
  | { ok: false; error: sync.JoinError };

/** Why this phone lost its circle: removed by family, or the family code changed twice offline. */
export type LostAccess = "removed" | "keyLost" | null;

type Store = {
  ready: boolean;
  demo: boolean;
  lang: Lang;
  data: Data;
  me: Member | undefined;
  inviteCode: string;
  now: number;
  /** "off": this build has no sync server; "ok"/"offline": the last sync worked or didn't. */
  syncState: "off" | "ok" | "offline";
  synced: boolean;
  /** True while a change to the family's shared data (e.g. questions) waits for internet. */
  circlePending: boolean;
  lostAccess: LostAccess;
  installPrompt: (() => Promise<void>) | null;
  reminder: string | null;
  reminderDue: boolean;
  setReminder: (time: string | null) => Promise<boolean>;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  tl: (key: string) => string[];
  ago: (ts: number | null) => string;
  setup: (p: {
    name: string;
    role: Role;
    phone?: string;
    place?: string;
    seed: string;
    familyName: string;
    vault: VaultItem[];
    joined?: Extract<JoinResult, { ok: true }>;
  }) => Promise<void>;
  joinRemote: (code: string) => Promise<JoinResult>;
  createInvite: () => Promise<{ code: string; expiresAt: number }>;
  saveVault: (v: VaultItem[]) => Promise<void>;
  checkIn: (memberId?: string) => Promise<void>;
  addMember: (m: Omit<Member, "id" | "lastCheckIn">) => Promise<void>;
  removeMember: (id: string) => Promise<void>;
  changeFamilyCode: () => Promise<void>;
  warnFamily: () => Promise<"sent" | "demo">;
  dismissAlert: (id: string) => void;
  syncNow: () => Promise<void>;
  startDemo: () => void;
  exitDemo: () => void;
  eraseAll: () => Promise<void>;
  newSeed: () => string;
  newId: () => string;
};

const Ctx = createContext<Store | null>(null);

async function persist(d: Data, pending: { me: boolean; circle: boolean }) {
  const vault = d.circle && d.vault.length ? await encryptJson(d.circle.seed, d.vault) : null;
  const p: Persisted = {
    version: 1,
    circle: d.circle,
    members: d.members,
    vault,
    marks: d.marks,
    alerts: d.alerts,
    pendingMe: pending.me,
    pendingCircle: pending.circle,
  };
  await idbSet(KEY, p);
}

async function load(): Promise<{ data: Data; pending: { me: boolean; circle: boolean } } | null> {
  const p = await idbGet<Persisted>(KEY);
  if (!p?.circle) return null;
  const vault = p.vault ? await decryptJson<VaultItem[]>(p.circle.seed, p.vault) : [];
  return {
    data: {
      circle: p.circle,
      members: p.members,
      vault,
      marks: p.marks ?? {},
      alerts: p.alerts ?? [],
    },
    pending: { me: !!p.pendingMe, circle: !!p.pendingCircle },
  };
}

/** Today's reminder time ("20:00") as a timestamp in this phone's time zone. */
function reminderAt(time: string, now: number): number {
  const [h = 20, m = 0] = time.split(":").map(Number);
  const d = new Date(now);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}
const startOfToday = (now: number) => new Date(now).setHours(0, 0, 0, 0);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [demo, setDemo] = useState(false);
  const [lang, setLangState] = useState<Lang>("en");
  const [data, setData] = useState<Data>(EMPTY);
  const [now, setNow] = useState(() => Date.now());
  const [deferred, setDeferred] = useState<{ prompt: () => Promise<void> } | null>(null);
  const [syncState, setSyncState] = useState<"off" | "ok" | "offline">("off");
  const [lostAccess, setLostAccess] = useState<LostAccess>(null);
  const [reminder, setReminderState] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const dataRef = useRef(data);
  const pending = useRef({ me: false, circle: false });
  // Mirrors pending.current.circle so screens can show "waiting to send" / "shared".
  const [circlePending, setCirclePending] = useState(false);
  const syncing = useRef<Promise<void> | null>(null);
  dataRef.current = data;

  // Seed the demo and the clock together so "1h ago" reads exactly 1h, not 59 min.
  const seedDemo = useCallback(() => {
    const t0 = Date.now();
    seedDemoStorage(t0);
    setNow(t0);
    setData(readDemoStorage() ?? EMPTY);
    setDemo(true);
  }, []);

  /**
   * One sync round: send what this phone changed while offline, then fetch the circle.
   * Never throws; a failure just leaves syncState "offline" until the next try.
   */
  const syncNow = useCallback(async () => {
    if (syncing.current) return syncing.current;
    const run = async () => {
      const d = dataRef.current;
      const r = d.circle?.remote;
      if (!d.circle || !r || isDemo()) return;
      let seed = d.circle.seed;
      let remote = r;
      const seeds = () => [seed, remote.prevSeed].filter((s): s is string => !!s);
      try {
        const me = d.members.find((m) => m.isMe);
        if (pending.current.me && me) {
          await sync.pushMe(remote.circleId, remote.memberId, seed, profileOf(me), me.lastCheckIn);
          pending.current.me = false;
        }
        if (pending.current.circle) {
          await sync.pushCircle(remote.circleId, seed, circleData(d));
          pending.current.circle = false;
          setCirclePending(false);
        }
        let p = await sync.pull(remote.circleId, seeds());
        if (p.keyVersion > remote.keyVersion) {
          // Someone changed the family code: switch to the new key and re-lock our profile.
          const next = await sync.adoptNewKey(remote.circleId, seeds(), p.rekeyLocked);
          if (!next) {
            setLostAccess("keyLost");
            return;
          }
          remote = { ...remote, keyVersion: p.keyVersion, prevSeed: seed };
          seed = next;
          if (me)
            await sync.pushMe(
              remote.circleId,
              remote.memberId,
              seed,
              profileOf(me),
              me.lastCheckIn,
            );
          p = await sync.pull(remote.circleId, seeds());
        }
        // Use the latest local data: the user may have tapped something during the fetch.
        const merged = merge(dataRef.current, p, remote, seed);
        dataRef.current = merged;
        setData(merged);
        await persist(merged, pending.current);
        setSyncState("ok");
        setLostAccess(null);
      } catch (err) {
        if (err instanceof sync.NotInCircle) setLostAccess("removed");
        setSyncState("offline");
      }
    };
    syncing.current = run().finally(() => (syncing.current = null));
    return syncing.current;
  }, []);

  /** Save a change on this phone at once, then send it to the family in the background. */
  const update = useCallback(
    async (next: Data, changed: { me?: boolean; circle?: boolean } = {}) => {
      dataRef.current = next;
      setData(next);
      if (isDemo()) return writeDemoStorage(next);
      if (next.circle?.remote) {
        if (changed.me) pending.current.me = true;
        if (changed.circle) {
          pending.current.circle = true;
          setCirclePending(true);
        }
      }
      await persist(next, pending.current);
      if (next.circle?.remote && (changed.me || changed.circle)) void syncNow();
    },
    [syncNow],
  );

  useEffect(() => {
    const l = localStorage.getItem(LANG_KEY);
    if (l === "en" || l === "ne" || l === "hi") setLangState(l);
    setReminderState(localStorage.getItem(REMINDER_KEY));
    try {
      setDismissed(JSON.parse(localStorage.getItem(DISMISSED_KEY) ?? "[]") as string[]);
    } catch {
      /* ignore damaged list */
    }
    const onBip = (e: Event) => {
      e.preventDefault();
      setDeferred(e as unknown as { prompt: () => Promise<void> });
    };
    window.addEventListener("beforeinstallprompt", onBip);
    const tick = setInterval(() => setNow(Date.now()), 30000);
    (async () => {
      try {
        // Older builds kept the flag in localStorage, which trapped phones in the demo.
        localStorage.removeItem(DEMO_FLAG);
        if (isDemo()) {
          const d = readDemoStorage();
          if (d) {
            setDemo(true);
            setData(d);
          } else seedDemo(); // damaged demo data: start the demo fresh
          return;
        }
        const saved = await load();
        if (saved) {
          pending.current = saved.pending;
          setCirclePending(saved.pending.circle);
          dataRef.current = saved.data;
          setData(saved.data);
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
  }, [seedDemo]);

  // Live family sync while this phone is in a synced circle: realtime updates, a sync when the
  // phone comes back online or the app comes back to the front, and a slow poll as a safety net.
  const circleId = demo ? undefined : data.circle?.remote?.circleId;
  useEffect(() => {
    if (!circleId) {
      setSyncState("off");
      return;
    }
    void syncNow();
    const stop = sync.subscribe(circleId, () => void syncNow());
    const again = () => void syncNow();
    const onVisible = () => document.visibilityState === "visible" && again();
    window.addEventListener("online", again);
    document.addEventListener("visibilitychange", onVisible);
    const poll = setInterval(again, 60000);
    return () => {
      stop();
      window.removeEventListener("online", again);
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(poll);
    };
  }, [circleId, syncNow]);

  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : lang;
  }, [lang]);

  const me = data.members.find((m) => m.isMe);
  const reminderDue =
    !!reminder &&
    !!me &&
    !demo &&
    now >= reminderAt(reminder, now) &&
    (me.lastCheckIn ?? 0) < startOfToday(now);

  // Daily check-in reminder: a notification once a day, if the phone allows it. Browsers only
  // run this while SafeCall is open or in the background; Home also shows a reminder banner.
  useEffect(() => {
    if (!reminderDue) return;
    const today = new Date(now).toDateString();
    if (localStorage.getItem(REMINDED_KEY) === today) return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    localStorage.setItem(REMINDED_KEY, today);
    const title = translate(lang, "reminder.notifTitle");
    const body = translate(lang, "reminder.notifText");
    const show = async () => {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) await reg.showNotification(title, { body, icon: "/icon-192.png", tag: "checkin" });
      else new Notification(title, { body, icon: "/icon-192.png" });
    };
    show().catch(() => undefined);
  }, [reminderDue, now, lang]);

  const store = useMemo<Store>(() => {
    const t = (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars);
    const remote = data.circle?.remote;
    return {
      ready,
      demo,
      lang,
      data: { ...data, alerts: data.alerts.filter((a) => !dismissed.includes(a.id)) },
      now,
      me,
      inviteCode: data.circle ? inviteCodeFor(data.circle.seed) : "",
      syncState: demo ? "off" : syncState,
      synced: !demo && !!remote,
      circlePending: !demo && !!remote && circlePending,
      lostAccess: demo ? null : lostAccess,
      installPrompt: deferred
        ? async () => {
            await deferred.prompt();
            setDeferred(null);
          }
        : null,
      reminder,
      reminderDue,
      setReminder: async (time) => {
        if (!time) {
          localStorage.removeItem(REMINDER_KEY);
          setReminderState(null);
          return true;
        }
        localStorage.setItem(REMINDER_KEY, time);
        localStorage.removeItem(REMINDED_KEY);
        setReminderState(time);
        if (typeof Notification === "undefined") return false;
        if (Notification.permission === "default") await Notification.requestPermission();
        return Notification.permission === "granted";
      },
      setLang: (l) => {
        setLangState(l);
        localStorage.setItem(LANG_KEY, l);
      },
      t,
      tl: (key) => translateList(lang, key),
      ago: (ts) => timeAgo(lang, ts, now),
      joinRemote: async (code) => {
        const r = await sync.joinWithInvite(code);
        if (!r.ok) return r;
        try {
          const p = await sync.pull(r.circleId, [r.seed]);
          return { ...r, data: p.data };
        } catch {
          return { ...r, data: null };
        }
      },
      setup: async ({ name, role, phone, place, seed, familyName, vault, joined }) => {
        clearDemoStorage();
        setDemo(false);
        const t0 = Date.now();
        const meMember: Member = {
          id: uid(),
          name,
          role,
          ...(phone ? { phone } : {}),
          ...(place ? { place } : {}),
          lastCheckIn: t0,
          isMe: true,
        };
        const k = normalizeSeed(seed);
        let circle: Circle = { seed: k, familyName };
        let next: Data = { circle, members: [meMember], vault, marks: {}, alerts: [] };
        if (joined) {
          // Joined an existing synced circle: send our profile; keep the family's questions.
          circle = {
            seed: normalizeSeed(joined.seed),
            familyName: joined.data?.familyName || familyName,
            remote: { circleId: joined.circleId, memberId: joined.memberId, keyVersion: 1 },
          };
          const familyVault = joined.data?.vault.length ? joined.data.vault : vault;
          next = {
            ...next,
            circle,
            members: [{ ...meMember, id: joined.memberId, app: true }],
            vault: familyVault,
            marks: joined.data?.marks ?? {},
          };
          await sync.pushMe(joined.circleId, joined.memberId, circle.seed, profileOf(meMember), t0);
          if (!joined.data?.vault.length) {
            await sync.pushCircle(joined.circleId, circle.seed, circleData(next));
          }
        } else if (sync.syncEnabled) {
          // A new circle on the sync server, with this phone as its first member.
          const r = await sync.createCircle(k, circleData(next), profileOf(meMember), t0);
          circle = { ...circle, remote: r };
          next = { ...next, circle, members: [{ ...meMember, id: r.memberId, app: true }] };
        }
        pending.current = { me: false, circle: false };
        setCirclePending(false);
        await update(next);
        if (next.circle?.remote) void syncNow();
      },
      createInvite: async () => {
        const d = dataRef.current;
        if (!d.circle?.remote) throw new Error("not synced");
        return sync.createInvite(d.circle.remote.circleId, d.circle.seed);
      },
      saveVault: (vault) => update({ ...dataRef.current, vault }, { circle: true }),
      checkIn: (memberId) => {
        const d = dataRef.current;
        const target = d.members.find((m) => (memberId ? m.id === memberId : m.isMe));
        if (!target) return Promise.resolve();
        const t1 = Date.now();
        // Another app user marked safe after a real phone call: shared as a "mark".
        if (target.app && !target.isMe) {
          return update(
            {
              ...d,
              marks: { ...d.marks, [target.id]: t1 },
              members: d.members.map((m) => (m.id === target.id ? { ...m, lastCheckIn: t1 } : m)),
            },
            { circle: true },
          );
        }
        return update(
          {
            ...d,
            members: d.members.map((m) => (m.id === target.id ? { ...m, lastCheckIn: t1 } : m)),
          },
          target.isMe ? { me: true } : { circle: true },
        );
      },
      addMember: (m) => {
        const d = dataRef.current;
        return update(
          { ...d, members: [...d.members, { ...m, id: uid(), lastCheckIn: null }] },
          { circle: true },
        );
      },
      removeMember: async (id) => {
        const d = dataRef.current;
        const target = d.members.find((m) => m.id === id);
        if (!target || target.isMe) return;
        const rest = { ...d, members: d.members.filter((m) => m.id !== id) };
        if (target.app && d.circle?.remote) {
          // They still know the family code, so it changes: their phone is locked out.
          await sync.removeRemoteMember(id);
          dataRef.current = rest;
          await store.changeFamilyCode();
          return;
        }
        await update(rest, { circle: true });
      },
      changeFamilyCode: async () => {
        const d = dataRef.current;
        if (!d.circle) return;
        const newSeed = generateSeed();
        const r = d.circle.remote;
        if (r && !isDemo()) {
          await syncNow(); // send anything pending under the old key first
          const cur = dataRef.current;
          const v = await sync.rotateKey(
            r.circleId,
            cur.circle!.seed,
            newSeed,
            r.keyVersion,
            circleData(cur),
          );
          const next: Data = {
            ...cur,
            circle: {
              ...cur.circle!,
              seed: newSeed,
              remote: { ...r, keyVersion: v, prevSeed: cur.circle!.seed },
            },
          };
          await update(next, { me: true });
          return;
        }
        await update({ ...d, circle: { ...d.circle, seed: newSeed } });
      },
      warnFamily: async () => {
        const d = dataRef.current;
        const r = d.circle?.remote;
        const meM = d.members.find((m) => m.isMe);
        if (isDemo() || !r || !d.circle || !meM) return "demo";
        await sync.sendAlert(r.circleId, d.circle.seed, r.memberId, meM.name);
        return "sent";
      },
      dismissAlert: (id) => {
        setDismissed((xs) => {
          const next = [...xs, id].slice(-50);
          localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
          return next;
        });
      },
      syncNow,
      startDemo: seedDemo,
      exitDemo: () => {
        clearDemoStorage();
        setDemo(false);
        setData(EMPTY);
        load()
          .then((saved) => {
            if (!saved) return;
            pending.current = saved.pending;
            setCirclePending(saved.pending.circle);
            dataRef.current = saved.data;
            setData(saved.data);
          })
          .catch(() => undefined);
      },
      eraseAll: async () => {
        const r = dataRef.current.circle?.remote;
        if (r && !isDemo()) await sync.leave(r.memberId);
        clearDemoStorage();
        await idbDel(KEY);
        pending.current = { me: false, circle: false };
        setCirclePending(false);
        dataRef.current = EMPTY;
        setDemo(false);
        setData(EMPTY);
        setLostAccess(null);
      },
      newSeed: generateSeed,
      newId: uid,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `store` refers to itself only inside callbacks
  }, [
    ready,
    demo,
    lang,
    data,
    now,
    deferred,
    update,
    seedDemo,
    syncNow,
    syncState,
    circlePending,
    lostAccess,
    reminder,
    reminderDue,
    dismissed,
    me,
  ]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}
