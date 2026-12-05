import type { TableMenu } from './match.ts';
import type { Passport } from './types.ts';

export interface MemberView {
  id: string; name: string; persona: string; dna: Passport['dna']; diet: Passport['diet']; allergies: Passport['allergies'];
  heatMax: number; explorer: number; favourites: string[]; online: boolean; friendOf?: string;
}
export interface CartLine { dishId: number; qty: number; by: string[] }
export interface OrderView { number: number; lines: { dishId: number; qty: number }[]; total: number; sentAt: number; seen: boolean; served: boolean }
export interface TableEvent { id: number; kind: 'join' | 'add' | 'send' | 'seen' | 'served'; who: string; text: string; at: number }
export interface TableView {
  code: string; me: string | null; members: MemberView[]; menu: TableMenu; cart: CartLine[]; total: number;
  orders: OrderView[]; ratings: Record<number, Record<string, 1 | 0 | -1>>;
  /** Recent activity, newest last, so phones can show live moments. */
  events: TableEvent[];
}
export interface StaffTable {
  code: string; people: { name: string; diet: string; allergies: string[]; heatMax: number; persona: string }[];
  orders: OrderView[]; harmony: number; events: TableEvent[];
}
export interface StaffView {
  tables: StaffTable[];
  personas: Record<string, number>;
  dishCounts: Record<number, number>;
  hiddenCounts: Record<number, number>;
  ratings: Record<number, { yes: number; meh: number; no: number }>;
  diners: number;
}

export type ClientMsg =
  | { t: 'hello'; memberId?: string }
  | { t: 'join'; passport: Passport }
  | { t: 'friend'; passport: Passport }
  | { t: 'remove'; memberId: string }
  | { t: 'cart'; dishId: number; qty: number }
  | { t: 'send' }
  | { t: 'rate'; dishId: number; value: 1 | 0 | -1 }
  | { t: 'staff' }
  | { t: 'seen'; code: string; number: number }
  | { t: 'served'; code: string; number: number }
  | { t: 'hb' };

export type ServerMsg =
  | { t: 'state'; view: TableView }
  | { t: 'joined'; memberId: string }
  | { t: 'unknown' }
  | { t: 'staff'; view: StaffView }
  | { t: 'busy' }
  | { t: 'hb' };
