import { CATALOGUE, buildPassport, simulateOrders } from './imports.ts';
import { MENU } from './menu.ts';
import type { Allergen, Course, DietChoice, Dish, Passport, Taste } from './types.ts';
import { AXES } from './types.ts';

/** Diet and allergy rules. A dish that fails is hidden, never just ranked low. */
export function canEat(p: Passport, d: Dish): boolean {
  if (d.allergens.some((a) => p.allergies.includes(a))) return false;
  if (p.diet === 'Jain') return d.diet === 'veg' && d.jain;
  if (p.diet === 'Veg') return d.diet === 'veg';
  if (p.diet === 'Egg') return d.diet !== 'nonveg';
  return true;
}

/** Allergens worth asking about for a diet: only those found in a dish that diet can eat. A vegetarian is never asked about shellfish. */
export function allergensFor(diet: DietChoice, list: Allergen[], menu: Dish[] = MENU): Allergen[] {
  const eats = menu.filter((d) => canEat({ diet, allergies: [] } as unknown as Passport, d));
  return list.filter((a) => eats.some((d) => d.allergens.includes(a)));
}

/** How much of the dish's character this person enjoys, 0 to 1. A dish heavy on axes you don't like scores low. */
function fit(dna: Taste, t: Taste): number {
  const weight = AXES.reduce((s, a) => s + t[a], 0);
  if (weight === 0) return 0.5;
  return AXES.reduce((s, a) => s + t[a] * dna[a], 0) / weight;
}

/** Match score 5 to 99. Mostly taste fit, a small nudge for well-rated dishes, minus 22 per heat level above your limit. */
export function match(p: Passport, d: Dish): number {
  const over = Math.max(0, d.heat - p.heatMax);
  const raw = 22 + 72 * fit(p.dna, d.taste) + 8 * Math.min(1, Math.max(0, (d.rating - 3.8) / 1.2)) - over * 22;
  return Math.max(5, Math.min(99, Math.round(raw)));
}

const NAMES: Record<keyof Taste, string> = { spicy: 'heat', sweet: 'sweet things', umami: 'savoury depth', tangy: 'tang', smoky: 'smoke', creamy: 'creamy food' };
const catTaste = (name: string): Taste | undefined => {
  const c = CATALOGUE.find((x) => x[0] === name);
  return c && (Object.fromEntries(AXES.map((a, i) => [a, c[3][i]])) as Taste);
};
const closeness = (a: Taste, b: Taste) => 1 - AXES.reduce((s, x) => s + Math.abs(a[x] - b[x]), 0) / AXES.length;

/** One short reason, in plain words, why this dish suits this person. */
export function reason(p: Passport, d: Dish): string {
  if (p.heatMax < d.heat) return `Hotter than you usually go`;
  let best: { name: string; c: number } | undefined;
  for (const f of p.favourites) {
    const t = catTaste(f);
    if (!t || f === d.name) continue;
    const c = closeness(t, d.taste);
    if (!best || c > best.c) best = { name: f, c };
  }
  if (p.favourites.includes(d.name)) return `You order this a lot`;
  if (best && best.c > 0.82) return `Tastes like your ${best.name}`;
  const top = AXES.filter((a) => d.taste[a] >= 0.5).sort((a, b) => p.dna[b] * d.taste[b] - p.dna[a] * d.taste[a])[0];
  return top && p.dna[top] >= 0.6 ? `You love ${NAMES[top]}` : `A gentle new one for you`;
}

/** Sample passports standing in for "people like you". Generated, not real. */
export const SAMPLE_PASSPORTS: Passport[] = Array.from({ length: 60 }, (_, i) =>
  buildPassport({ name: `Sample ${i + 1}`, orders: simulateOrders(`sample-${i}`, ['Zomato', 'Swiggy']), diet: i % 4 === 0 ? 'Veg' : 'Non-veg', allergies: [], heatMax: 1 + (i % 3), sources: ['Zomato', 'Swiggy'] }));

/** "People with a passport like yours loved it": average match among the 8 closest sample passports. */
export function peerScore(p: Passport, d: Dish, peers = SAMPLE_PASSPORTS): number {
  const near = [...peers].sort((a, b) => closeness(b.dna, p.dna) - closeness(a.dna, p.dna)).slice(0, 8);
  return near.reduce((s, q) => s + match(q, d), 0) / near.length;
}

export interface Pick { dish: Dish; qty: number; score: number; scores: Record<string, number> }
export interface PersonPicks { name: string; best?: Pick; newForYou?: Pick; drink?: Pick; hidden: number }
export interface TableMenu { share: Pick[]; people: PersonPicks[]; harmony: number; hiddenForTable: number }

const SHARE_PLAN: [Course, number][] = [['Starters', 2], ['Mains', 2], ['Rice', 1], ['Breads', 1], ['Desserts', 1]];

/** Quantity for the group: breads one each, others by how many a portion serves. */
export const qtyFor = (d: Dish, people: number) => (d.course === 'Breads' ? people : Math.max(1, Math.ceil(people / d.serves)));

/** The table menu. Shared dishes everyone can eat, ranked by the average AND the least-happy person, so nobody is left out. */
export function tableMenu(passports: Passport[], menu: Dish[]): TableMenu {
  const n = passports.length;
  const scoreAll = (d: Dish) => Object.fromEntries(passports.map((p) => [p.name, match(p, d)]));
  const share: Pick[] = [];
  for (const [course, count] of SHARE_PLAN) {
    const ok = menu.filter((d) => d.course === course && passports.every((p) => canEat(p, d)));
    const ranked = ok.map((d) => {
      const scores = scoreAll(d);
      const vals = Object.values(scores);
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      return { dish: d, qty: qtyFor(d, n), scores, score: Math.round(0.5 * mean + 0.5 * Math.min(...vals)) };
    }).sort((a, b) => b.score - a.score || a.dish.id - b.dish.id);
    share.push(...ranked.slice(0, count));
  }
  const shared = new Set(share.map((s) => s.dish.id));
  const people = passports.map((p): PersonPicks => {
    const mine = menu.filter((d) => canEat(p, d)).map((d) => ({ dish: d, qty: 1, score: match(p, d), scores: { [p.name]: match(p, d) } }));
    const food = mine.filter((x) => x.dish.course !== 'Drinks' && x.dish.course !== 'Breads' && x.dish.course !== 'Rice');
    const best = [...food].filter((x) => !shared.has(x.dish.id)).sort((a, b) => b.score - a.score)[0];
    const fresh = food.filter((x) => x.dish.id !== best?.dish.id && !shared.has(x.dish.id) && !p.favourites.includes(x.dish.name))
      .map((x) => ({ ...x, score: Math.round(peerScore(p, x.dish)) }))
      .sort((a, b) => b.score - a.score)[0];
    const drink = mine.filter((x) => x.dish.course === 'Drinks').sort((a, b) => b.score - a.score)[0];
    return { name: p.name, best, newForYou: fresh, drink, hidden: menu.length - mine.length };
  });
  const harmony = n ? Math.round(passports.reduce((s, p) => s + Math.max(0, ...share.map((x) => x.scores[p.name] ?? 0)), 0) / n) : 0;
  const hiddenForTable = menu.filter((d) => passports.some((p) => !canEat(p, d))).length;
  return { share, people, harmony, hiddenForTable };
}

/** One short line on why a shared dish suits this table. Plain words, at most two parts. */
export function shareReason(d: Dish, people: { id: string; name: string; diet: Passport['diet']; allergies: Passport['allergies'] }[], scores: Record<string, number>): string {
  const parts: string[] = [];
  const vals = people.map((p) => scores[p.id] ?? 0);
  if (people.length === 0) return '';
  const top = people.reduce((a, b) => ((scores[b.id] ?? 0) > (scores[a.id] ?? 0) ? b : a));
  if (people.length > 1 && Math.min(...vals) >= 70) parts.push(`Everyone scores 70%+`);
  else if ((scores[top.id] ?? 0) >= 80) parts.push(people.length > 1 ? `Top pick for ${top.name}` : 'One of your top picks');
  const careful = people.find((p) => p.allergies.length > 0);
  const strict = people.find((p) => p.diet === 'Jain' || p.diet === 'Veg');
  const whose = (n: string) => (n === 'you' ? 'your' : `${n}'s`);
  if (careful && people.length > 1) parts.push(`Safe for ${whose(careful.name)} ${careful.allergies[0]} allergy`);
  else if (strict && people.length > 1 && d.diet === 'veg') parts.push(`Works for ${whose(strict.name)} ${strict.diet} diet`);
  if (!parts.length) parts.push(people.length > 1 ? 'Good for the whole table' : 'Suits your passport');
  return parts.slice(0, 2).join(' · ');
}
