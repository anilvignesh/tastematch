import { canEat, tableMenu } from '../shared/match.ts';
import { MENU, dish } from '../shared/menu.ts';
import type { CartLine, MemberView, OrderView, TableEvent, TableView } from '../shared/protocol.ts';
import type { Allergen, DietChoice, Passport } from '../shared/types.ts';
import { AXES } from '../shared/types.ts';

const DIETS: DietChoice[] = ['Veg', 'Egg', 'Non-veg', 'Jain'];
const ALLERGENS: Allergen[] = ['dairy', 'gluten', 'nuts', 'peanuts', 'shellfish', 'egg', 'soy'];
export const MAX_MEMBERS = 8;
const clamp01 = (x: unknown) => Math.max(0, Math.min(1, Number(x) || 0));

/** Never trust a passport from the network: keep only known fields, sizes and values. */
export function cleanPassport(raw: unknown): Passport | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const name = String(r.name ?? '').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 20);
  if (!name) return null;
  const dna = (r.dna ?? {}) as Record<string, unknown>;
  const list = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max).map((x) => String(x).slice(0, 40)) : []);
  return {
    name,
    diet: DIETS.includes(r.diet as DietChoice) ? (r.diet as DietChoice) : 'Non-veg',
    allergies: (Array.isArray(r.allergies) ? r.allergies : []).filter((a): a is Allergen => ALLERGENS.includes(a as Allergen)),
    heatMax: Math.max(0, Math.min(3, Math.round(Number(r.heatMax) || 0))),
    dna: Object.fromEntries(AXES.map((a) => [a, clamp01(dna[a])])) as Passport['dna'],
    cuisines: (Array.isArray(r.cuisines) ? r.cuisines : []).slice(0, 4).map((c) => ({ name: String((c as { name?: unknown })?.name ?? '').slice(0, 30), share: Math.max(0, Math.min(100, Number((c as { share?: unknown })?.share) || 0)) })),
    explorer: Math.max(0, Math.min(100, Math.round(Number(r.explorer) || 0))),
    persona: String(r.persona ?? '').slice(0, 30),
    favourites: list(r.favourites, 5),
    sources: list(r.sources, 3),
    orders: Math.max(0, Math.min(9999, Math.round(Number(r.orders) || 0))),
  };
}

interface Member { id: string; passport: Passport; online: boolean; friendOf?: string }

export class Table {
  code = '';
  private members: Member[] = [];
  private cart = new Map<number, { qty: number; by: Set<string> }>();
  private orders: OrderView[] = [];
  private ratings: Record<number, Record<string, 1 | 0 | -1>> = {};
  private seq = 0;
  private events: TableEvent[] = [];
  private eventSeq = 0;
  /** Bumped on every change, so the server can re-send views. */
  version = 0;
  private now: () => number;
  private nextOrder: () => number;

  constructor(now: () => number = Date.now, nextOrder: () => number = () => 100 + this.orders.length + 1) {
    this.now = now;
    this.nextOrder = nextOrder;
  }

  private log(kind: TableEvent['kind'], who: string, text: string) {
    this.events.push({ id: ++this.eventSeq, kind, who, text, at: this.now() });
    if (this.events.length > 20) this.events.shift();
  }
  private nameOf(id: string) { return this.members.find((m) => m.id === id)?.passport.name ?? 'Someone'; }

  has(id: string) { return this.members.some((m) => m.id === id); }
  size() { return this.members.length; }

  /** Unique display names, so "Anil" and "Anil" become "Anil" and "Anil 2". */
  private uniqueName(name: string) {
    const taken = new Set(this.members.map((m) => m.passport.name));
    if (!taken.has(name)) return name;
    for (let i = 2; ; i++) if (!taken.has(`${name} ${i}`)) return `${name} ${i}`;
  }

  join(raw: unknown, friendOf?: string): string | null {
    const p = cleanPassport(raw);
    if (!p || this.members.length >= MAX_MEMBERS) return null;
    if (friendOf && !this.has(friendOf)) return null;
    const id = `m${++this.seq}`;
    this.members.push({ id, passport: { ...p, name: this.uniqueName(p.name) }, online: !friendOf, friendOf });
    this.log('join', id, `${this.nameOf(id)} joined the table`);
    this.version++;
    return id;
  }

  /** You can remove yourself or a demo friend you added. */
  remove(by: string, id: string): boolean {
    const m = this.members.find((x) => x.id === id);
    if (!m || (id !== by && m.friendOf !== by)) return false;
    this.members = this.members.filter((x) => x.id !== id && x.friendOf !== id);
    for (const line of this.cart.values()) line.by.delete(id);
    this.version++;
    return true;
  }

  online(id: string, on: boolean) {
    const m = this.members.find((x) => x.id === id);
    if (m && m.online !== on) { m.online = on; this.version++; }
  }

  /** Sets a cart line to qty (0 removes it). Rejected if any person at the table cannot eat it and it is not a personal pick of the setter. */
  setCart(by: string, dishId: number, qty: number): boolean {
    if (!this.has(by) || !MENU.some((d) => d.id === dishId)) return false;
    const me = this.members.find((m) => m.id === by)!;
    if (!canEat(me.passport, dish(dishId))) return false;
    const q = Math.max(0, Math.min(20, Math.round(qty)));
    if (q === 0) this.cart.delete(dishId);
    else {
      const line = this.cart.get(dishId) ?? { qty: 0, by: new Set<string>() };
      if (q > line.qty) this.log('add', by, `${this.nameOf(by)} added ${dish(dishId).name}`);
      line.qty = q; line.by.add(by); this.cart.set(dishId, line);
    }
    this.version++;
    return true;
  }

  /** Sends the cart to the kitchen as one numbered order, then empties it. */
  send(by: string): OrderView | null {
    if (!this.has(by) || this.cart.size === 0) return null;
    const lines = [...this.cart].map(([dishId, l]) => ({ dishId, qty: l.qty }));
    const order: OrderView = { number: this.nextOrder(), lines, total: lines.reduce((s, l) => s + dish(l.dishId).price * l.qty, 0), sentAt: this.now(), seen: false, served: false };
    this.orders.push(order);
    this.log('send', by, `${this.nameOf(by)} sent order #${order.number} to the kitchen`);
    this.cart.clear();
    this.version++;
    return order;
  }

  seen(number: number) {
    const o = this.orders.find((x) => x.number === number);
    if (o && !o.seen) { o.seen = true; this.log('seen', 'kitchen', `The kitchen is cooking order #${number}`); this.version++; }
  }

  /** Food is on the table. Only after the kitchen has seen the order. */
  served(number: number) {
    const o = this.orders.find((x) => x.number === number);
    if (o && o.seen && !o.served) { o.served = true; this.log('served', 'kitchen', `Order #${number} is on your table`); this.version++; }
  }

  /** "Did it match?" Only dishes that reached the table can be rated: you can't judge food you haven't eaten. */
  rate(by: string, dishId: number, value: 1 | 0 | -1): boolean {
    if (!this.has(by) || ![1, 0, -1].includes(value)) return false;
    if (!this.orders.some((o) => o.served && o.lines.some((l) => l.dishId === dishId))) return false;
    const me = this.members.find((m) => m.id === by)!;
    if (!canEat(me.passport, dish(dishId))) return false; // you can't rate what you couldn't eat
    (this.ratings[dishId] ??= {})[by] = value;
    this.version++;
    return true;
  }

  passports() { return this.members.map((m) => ({ ...m.passport, name: m.id })); }
  people() { return this.members.map((m) => m.passport); }
  allOrders() { return this.orders; }
  allRatings() { return this.ratings; }

  view(me: string | null): TableView {
    const members: MemberView[] = this.members.map((m) => ({
      id: m.id, name: m.passport.name, persona: m.passport.persona, dna: m.passport.dna, diet: m.passport.diet, allergies: m.passport.allergies,
      heatMax: m.passport.heatMax, explorer: m.passport.explorer, favourites: m.passport.favourites, online: m.online, friendOf: m.friendOf,
    }));
    const cart: CartLine[] = [...this.cart].map(([dishId, l]) => ({ dishId, qty: l.qty, by: [...l.by] }));
    return {
      code: this.code, me: me && this.has(me) ? me : null, members,
      // Scores are keyed by member id, never by name.
      menu: tableMenu(this.passports(), MENU),
      cart, total: cart.reduce((s, l) => s + dish(l.dishId).price * l.qty, 0),
      orders: this.orders, ratings: this.ratings, events: this.events,
    };
  }
}
