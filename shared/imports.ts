import type { Allergen, DietChoice, Passport, Taste } from './types.ts';
import { AXES } from './types.ts';

/** SAMPLE delivery-app dishes used to simulate Zomato / Swiggy / Gmail imports. Not real order data. */
type Ext = [name: string, cuisine: string, veg: boolean, t: [number, number, number, number, number, number]];
export const CATALOGUE: Ext[] = [
  ['Chicken 65', 'South Indian', false, [.8, .1, .6, .3, .2, .05]],
  ['Butter Chicken', 'North Indian', false, [.3, .4, .6, .3, .2, .9]],
  ['Dal Makhani', 'North Indian', true, [.2, .1, .6, .1, .3, .9]],
  ['Paneer Butter Masala', 'North Indian', true, [.3, .4, .5, .3, .1, .9]],
  ['Chicken Biryani', 'Hyderabadi', false, [.5, .1, .7, .2, .3, .2]],
  ['Veg Biryani', 'Hyderabadi', true, [.4, .1, .5, .2, .2, .2]],
  ['Masala Dosa', 'South Indian', true, [.3, .05, .4, .4, .1, .2]],
  ['Chilli Chicken', 'Indo-Chinese', false, [.7, .3, .7, .4, .2, .05]],
  ['Veg Hakka Noodles', 'Indo-Chinese', true, [.4, .2, .6, .3, .1, 0]],
  ['Gobi Manchurian', 'Indo-Chinese', true, [.5, .3, .6, .4, .1, 0]],
  ['Pad Thai', 'Thai', false, [.3, .5, .6, .6, 0, .1]],
  ['Thai Green Curry', 'Thai', true, [.6, .3, .5, .3, 0, .7]],
  ['Margherita Pizza', 'Italian', true, [.05, .2, .6, .4, .2, .6]],
  ['Penne Arrabbiata', 'Italian', true, [.5, .2, .5, .6, 0, .1]],
  ['Alfredo Pasta', 'Italian', true, [0, .1, .5, 0, 0, 1]],
  ['Pork Ribs BBQ', 'American', false, [.3, .5, .7, .2, 1, .1]],
  ['Smash Burger', 'American', false, [.1, .2, .8, .2, .5, .4]],
  ['Peri Peri Fries', 'American', true, [.6, .1, .4, .3, .1, 0]],
  ['Chicken Shawarma', 'Lebanese', false, [.3, .1, .6, .4, .5, .4]],
  ['Falafel Wrap', 'Lebanese', true, [.2, .1, .4, .5, .1, .3]],
  ['Mutton Rogan Josh', 'Kashmiri', false, [.8, .1, .8, .2, .3, .2]],
  ['Goan Fish Curry', 'Goan', false, [.6, .2, .6, .7, .1, .5]],
  ['Prawn Ghee Roast', 'Mangalorean', false, [.9, .1, .7, .4, .3, .3]],
  ['Chole Bhature', 'North Indian', true, [.5, .1, .5, .5, .2, .2]],
  ['Pav Bhaji', 'Street food', true, [.5, .2, .5, .5, .1, .5]],
  ['Pani Puri', 'Street food', true, [.5, .3, .2, .9, 0, 0]],
  ['Tandoori Momos', 'Tibetan', false, [.5, .1, .6, .3, .7, .3]],
  ['Veg Momos', 'Tibetan', true, [.3, .1, .5, .3, .1, .1]],
  ['Gulab Jamun', 'Desserts', true, [0, .95, .1, 0, 0, .4]],
  ['Chocolate Brownie', 'Desserts', true, [0, .9, .2, 0, .1, .6]],
  ['Rasmalai', 'Desserts', true, [0, .8, .1, 0, 0, .8]],
  ['Mango Lassi', 'Drinks', true, [0, .8, .05, .2, 0, .8]],
  ['Cold Coffee', 'Drinks', true, [0, .7, .2, 0, .2, .7]],
  ['Fresh Lime Soda', 'Drinks', true, [0, .4, 0, .9, 0, 0]],
  ['Sushi Platter', 'Japanese', false, [.1, .2, .8, .3, 0, .1]],
  ['Ramen', 'Japanese', false, [.3, .1, 1, .1, .2, .4]],
];

export interface Order { dish: string; cuisine: string; times: number; rating?: number }

/** Deterministic random from a seed string, so the same mobile number always gets the same simulated history. */
export function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

const ARCHETYPES: { lean: Partial<Taste>; veg: boolean }[] = [
  { lean: { spicy: 1, umami: .6 }, veg: false },
  { lean: { creamy: 1, sweet: .4 }, veg: true },
  { lean: { tangy: 1, spicy: .5 }, veg: true },
  { lean: { smoky: 1, umami: .8 }, veg: false },
  { lean: { umami: 1, creamy: .3 }, veg: false },
  { lean: { sweet: 1, creamy: .6 }, veg: true },
];


/** Simulated order history from the delivery apps, seeded by mobile number. */
export function simulateOrders(seed: string, sources: string[]): Order[] {
  if (!sources.length) return [];
  const r = rng(seed);
  const arch = ARCHETYPES[Math.floor(r() * ARCHETYPES.length)];
  const pool = CATALOGUE.filter((c) => !arch.veg || c[2]);
  const weight = (c: Ext) => 0.15 + AXES.reduce((s, a, i) => s + (arch.lean[a] ?? 0) * c[3][i], 0) + r() * 0.5;
  const ranked = [...pool].sort((a, b) => weight(b) - weight(a));
  const count = 8 + Math.floor(r() * 6) * sources.length;
  return ranked.slice(0, Math.min(count, ranked.length)).map((c, i) => ({
    dish: c[0], cuisine: c[1], times: Math.max(1, Math.round((14 - i) * (0.5 + r()) / 2)), rating: r() < 0.6 ? 4 + Math.round(r()) : undefined,
  }));
}

/** Average taste of the sample dishes, per axis. */
const AVERAGE = Object.fromEntries(AXES.map((a, i) => [a, CATALOGUE.reduce((s, c) => s + c[3][i], 0) / CATALOGUE.length])) as Taste;

export const PERSONAS: Record<keyof Taste, string> = {
  spicy: 'Fire Chaser', sweet: 'Sweet Tooth', umami: 'Umami Hunter', tangy: 'Tang Seeker', smoky: 'Smoke Lover', creamy: 'Creamy Comforter',
};

/** Builds a passport from orders (imported) or from tasted dishes (no history). Pure. */
export function buildPassport(input: { name: string; orders: Order[]; diet: DietChoice; allergies: Allergen[]; heatMax: number; sources: string[] }): Passport {
  const { orders } = input;
  const byName = new Map(CATALOGUE.map((c) => [c[0], c]));
  const sum: Taste = { spicy: 0, sweet: 0, umami: 0, tangy: 0, smoky: 0, creamy: 0 };
  let total = 0;
  for (const o of orders) {
    const c = byName.get(o.dish);
    if (!c) continue;
    const w = o.times * (o.rating ? o.rating / 4 : 1);
    AXES.forEach((a, i) => { sum[a] += c[3][i] * w; });
    total += w;
  }
  const raw = total ? (Object.fromEntries(AXES.map((a) => [a, sum[a] / total])) as Taste) : { spicy: .4, sweet: .4, umami: .5, tangy: .4, smoky: .3, creamy: .4 };
  const peak = Math.max(...AXES.map((a) => raw[a]), 0.01);
  const dna = Object.fromEntries(AXES.map((a) => [a, Math.round(Math.min(1, raw[a] / peak) * 100) / 100])) as Taste;
  const cuisineCount = new Map<string, number>();
  for (const o of orders) cuisineCount.set(o.cuisine, (cuisineCount.get(o.cuisine) ?? 0) + o.times);
  const ctotal = [...cuisineCount.values()].reduce((a, b) => a + b, 0) || 1;
  const cuisines = [...cuisineCount].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([name, n]) => ({ name, share: Math.round((n / ctotal) * 100) }));
  // The profile names what stands out against the average dish, not what nearly every dish has (umami).
  const lift = (a: keyof Taste) => raw[a] - AVERAGE[a];
  const top = AXES.reduce((best, a) => (lift(a) > lift(best) ? a : best), AXES[0]);
  const explorer = Math.min(100, Math.round((cuisineCount.size / 12) * 70 + Math.min(1, orders.length / 30) * 30));
  return {
    name: input.name, diet: input.diet, allergies: input.allergies, heatMax: input.heatMax, dna,
    cuisines, explorer, persona: PERSONAS[top],
    favourites: [...orders].sort((a, b) => b.times - a.times).slice(0, 5).map((o) => o.dish),
    sources: input.sources, orders: orders.reduce((s, o) => s + o.times, 0),
  };
}
