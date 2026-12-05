import { dish } from './menu.ts';

export type HungerBand = 'Not enough' | 'About right' | 'Plenty';
export interface Hunger { portions: number; ratio: number; band: HungerBand; morePortions: number }

/** How full the table will be. Portions = serves × qty (drinks count 0); ratio = portions per person. */
export function hunger(lines: { dishId: number; qty: number }[], people: number): Hunger {
  const portions = lines.reduce((s, l) => { const d = dish(l.dishId); return s + (d.course === 'Drinks' ? 0 : d.serves * l.qty); }, 0);
  const ratio = people > 0 ? portions / people : 0;
  const r = Math.round(ratio * 100) / 100;
  const band: HungerBand = r < 0.8 ? 'Not enough' : r <= 1.3 ? 'About right' : 'Plenty';
  // Portions still needed to reach one each. Only when it is not enough yet.
  const morePortions = band === 'Not enough' && people > 0 ? Math.ceil(people - portions) : 0;
  return { portions, ratio, band, morePortions };
}
