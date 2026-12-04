import { useSyncExternalStore } from 'react';
import type { Passport } from '../../shared/types.ts';

/** Demo login: any 10-digit Indian mobile with this code. Nothing leaves the phone except the passport you take to a table. */
export const DEMO_CODE = '2894';
const KEY = 'tastematch-account';

export interface Account {
  mobile: string;
  passport: Passport | null;
  points: number;
  badges: string[];
  /** Dishes rated after a meal, by dish id. */
  rated: Record<number, 1 | 0 | -1>;
}

let cache: { raw: string | null; value: Account | null } = { raw: null, value: null };
const listeners = new Set<() => void>();

function read(): Account | null {
  const raw = localStorage.getItem(KEY);
  if (raw === cache.raw) return cache.value;
  let value: Account | null = null;
  try { value = raw ? (JSON.parse(raw) as Account) : null; } catch { value = null; }
  cache = { raw, value };
  return value;
}
function write(a: Account | null) {
  if (a) localStorage.setItem(KEY, JSON.stringify(a)); else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) l(); };
  window.addEventListener('storage', onStorage);
  return () => { listeners.delete(l); window.removeEventListener('storage', onStorage); };
};

export const useAccount = () => useSyncExternalStore(subscribe, read, () => null);
export const getAccount = read;

export const validMobile = (m: string) => /^[6-9]\d{9}$/.test(m);
export const maskMobile = (m: string) => (m === GUEST ? 'Guest' : `${m.slice(0, 2)}••••••${m.slice(-2)}`);
export const GUEST = 'guest';

export function login(mobile: string) {
  const cur = read();
  if (cur?.mobile === mobile) return;
  write({ mobile, passport: null, points: 0, badges: [], rated: {} });
}
export const logout = () => write(null);
/** Guest: a ready-made passport for a 2-tap demo. No mobile number. */
export function loginGuest(p: Passport) { write({ mobile: GUEST, passport: p, points: 0, badges: [], rated: {} }); }
export function update(fn: (a: Account) => Account) { const a = read(); if (a) write(fn(a)); }
export const savePassport = (p: Passport) => update((a) => ({ ...a, passport: p }));

/** Points and badges. Returns the points actually added (0 if the badge was already earned). */
export function earn(points: number, badge?: string): number {
  const a = read();
  if (!a || (badge && a.badges.includes(badge))) return 0;
  write({ ...a, points: a.points + points, badges: badge ? [...a.badges, badge] : a.badges });
  return points;
}
export const REWARD_AT = 300;
