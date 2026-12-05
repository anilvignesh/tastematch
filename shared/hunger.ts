import { dish } from './menu.ts';
import type { Dish } from './types.ts';

export type HungerBand = 'Not enough' | 'About right' | 'Plenty';
export interface Hunger { portions: number; ratio: number; band: HungerBand; morePortions: number }

/** How much of one person's meal a single serving is. A starter or a naan alone is not dinner. */
export function fill(d: Dish): number {
  if (d.course === 'Mains' || /biryani/i.test(d.name)) return 1;
  if (d.course === 'Starters' || d.course === 'Rice' || d.course === 'Breads') return 0.5;
  return 0; // desserts and drinks
}

/** How full the table will be. Portions = serves × qty × fill; ratio = portions per person. */
export function hunger(lines: { dishId: number; qty: number }[], people: number): Hunger {
  const portions = lines.reduce((s, l) => { const d = dish(l.dishId); return s + d.serves * l.qty * fill(d); }, 0);
  const ratio = people > 0 ? portions / people : 0;
  const r = Math.round(ratio * 100) / 100;
  const band: HungerBand = r < 0.8 ? 'Not enough' : r <= 1.3 ? 'About right' : 'Plenty';
  // Portions still needed to reach one each. Only when it is not enough yet.
  const morePortions = band === 'Not enough' && people > 0 ? Math.ceil(people - portions) : 0;
  return { portions, ratio, band, morePortions };
}
