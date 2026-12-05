import { dish } from './menu.ts';
import type { Dish } from './types.ts';

export type HungerBand = 'Not enough' | 'About right' | 'Plenty';
export interface Hunger { portions: number; ratio: number; band: HungerBand; morePortions: number; needsCurry: boolean; needsSide: boolean }

/** How much of one person's meal a single serving is. A starter or a naan alone is not dinner. */
export function fill(d: Dish): number {
  if (d.course === 'Mains' || /biryani/i.test(d.name)) return 1;
  if (d.course === 'Starters' || d.course === 'Rice' || d.course === 'Breads') return 0.5;
  return 0; // desserts and drinks
}

/** How full the table will be. Portions = serves × qty × fill; ratio = portions per person. */
export function hunger(lines: { dishId: number; qty: number }[], people: number): Hunger {
  const dishes = lines.filter((l) => l.qty > 0).map((l) => ({ d: dish(l.dishId), qty: l.qty }));
  // Naan and plain rice are eaten with a curry. With no main in the order they fill nobody.
  const hasMain = dishes.some(({ d }) => fill(d) === 1);
  const side = (d: Dish) => d.course === 'Breads' || (d.course === 'Rice' && fill(d) < 1);
  const needsCurry = !hasMain && dishes.some(({ d }) => side(d));
  // A curry wants naan or rice. Biryani already is rice.
  const needsSide = dishes.some(({ d }) => d.course === 'Mains') && !dishes.some(({ d }) => d.course === 'Breads' || d.course === 'Rice');
  const portions = dishes.reduce((s, { d, qty }) => s + (side(d) && !hasMain ? 0 : d.serves * qty * fill(d)), 0);
  const ratio = people > 0 ? portions / people : 0;
  const r = Math.round(ratio * 100) / 100;
  const band: HungerBand = r < 0.8 ? 'Not enough' : r <= 1.3 ? 'About right' : 'Plenty';
  // Portions still needed to reach one each. Only when it is not enough yet.
  const morePortions = band === 'Not enough' && people > 0 ? Math.ceil(people - portions) : 0;
  return { portions, ratio, band, morePortions, needsCurry, needsSide };
}
