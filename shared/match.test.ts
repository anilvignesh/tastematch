import { describe, expect, it } from 'vitest';
import { buildPassport, simulateOrders } from './imports.ts';
import { canEat, match, qtyFor, reason, shareReason, tableMenu } from './match.ts';
import { MENU, dishByName } from './menu.ts';
import type { Passport } from './types.ts';

const pp = (over: Partial<Passport> = {}): Passport => ({
  name: 'A', diet: 'Non-veg', allergies: [], heatMax: 2, persona: '', cuisines: [], explorer: 50, favourites: [], sources: [], orders: 0,
  dna: { spicy: .5, sweet: .5, umami: .5, tangy: .5, smoky: .5, creamy: .5 }, ...over,
});
const d = (n: string) => dishByName(n)!;

describe('canEat', () => {
  it('hides dishes with an allergen', () => {
    expect(canEat(pp({ allergies: ['nuts'] }), d('Butter Chicken'))).toBe(false);
    expect(canEat(pp({ allergies: ['nuts'] }), d('Tandoori Chicken'))).toBe(true);
  });
  it('Jain sees only Jain-friendly veg dishes', () => {
    const j = pp({ diet: 'Jain' });
    expect(canEat(j, d('Jain Veg Kurma'))).toBe(true);
    expect(canEat(j, d('Dal Makhani'))).toBe(false);
    expect(MENU.filter((x) => canEat(j, x)).every((x) => x.jain && x.diet === 'veg')).toBe(true);
  });
  it('Veg never sees egg or meat; Egg sees egg but not meat', () => {
    expect(canEat(pp({ diet: 'Veg' }), d('Egg Curry'))).toBe(false);
    expect(canEat(pp({ diet: 'Egg' }), d('Egg Curry'))).toBe(true);
    expect(canEat(pp({ diet: 'Egg' }), d('Butter Chicken'))).toBe(false);
  });
});

describe('match', () => {
  it('a spice lover scores Rogan Josh above Rasmalai', () => {
    const fire = pp({ heatMax: 3, dna: { spicy: 1, sweet: .1, umami: .8, tangy: .4, smoky: .5, creamy: .1 } });
    expect(match(fire, d('Mutton Rogan Josh'))).toBeGreaterThan(match(fire, d('Rasmalai')));
  });
  it('a dish above your heat limit loses 22 points per level', () => {
    const a = pp({ heatMax: 3 }), b = pp({ heatMax: 1 });
    expect(match(a, d('Mutton Rogan Josh')) - match(b, d('Mutton Rogan Josh'))).toBe(44);
  });
  it('stays between 5 and 99', () => {
    for (const x of MENU) { const s = match(pp(), x); expect(s).toBeGreaterThanOrEqual(5); expect(s).toBeLessThanOrEqual(99); }
  });
  it('says when a dish is hotter than you go', () => {
    expect(reason(pp({ heatMax: 1 }), d('Mutton Rogan Josh'))).toBe('Hotter than you usually go');
  });
});

describe('tableMenu', () => {
  const veg = pp({ name: 'Veg', diet: 'Veg', allergies: ['nuts'] });
  const meat = pp({ name: 'Meat' });
  const jain = pp({ name: 'Jain', diet: 'Jain' });
  it('shares only dishes everyone at the table can eat', () => {
    for (const table of [[veg, meat], [veg, meat, jain]]) {
      const t = tableMenu(table, MENU);
      expect(t.share.length).toBeGreaterThan(0);
      for (const s of t.share) for (const p of table) expect(canEat(p, s.dish)).toBe(true);
    }
  });
  it('personal picks respect each person, and are not repeats of the shared dishes', () => {
    const t = tableMenu([veg, meat], MENU);
    const shared = new Set(t.share.map((s) => s.dish.id));
    for (const p of t.people) {
      const who = p.name === 'Veg' ? veg : meat;
      for (const x of [p.best, p.newForYou, p.drink]) if (x) expect(canEat(who, x.dish)).toBe(true);
      expect(shared.has(p.best!.dish.id)).toBe(false);
    }
  });
  it('sizes portions for the group', () => {
    expect(qtyFor(d('Butter Naan'), 3)).toBe(3);
    expect(qtyFor(d('Chicken Dum Biryani'), 4)).toBe(2);
    expect(qtyFor(d('Gulab Jamun'), 3)).toBe(2);
  });
});

describe('passport', () => {
  it('the same mobile always gets the same history', () => {
    expect(simulateOrders('9876543210', ['Zomato'])).toEqual(simulateOrders('9876543210', ['Zomato']));
  });
  it('no sources means no orders and a neutral passport', () => {
    const p = buildPassport({ name: 'N', orders: [], diet: 'Veg', allergies: [], heatMax: 1, sources: [] });
    expect(p.orders).toBe(0);
    expect(Math.max(...Object.values(p.dna))).toBe(1);
  });
  it('DNA peaks at 1 and the persona names the top axis', () => {
    const p = buildPassport({ name: 'X', orders: simulateOrders('42', ['Zomato', 'Swiggy']), diet: 'Non-veg', allergies: [], heatMax: 2, sources: ['Zomato', 'Swiggy'] });
    expect(Math.max(...Object.values(p.dna))).toBe(1);
    expect(p.persona).toBeTruthy();
    expect(p.favourites.length).toBeGreaterThan(0);
  });
});

describe('shareReason', () => {
  const people = [
    { id: 'a', name: 'Anil', diet: 'Non-veg' as const, allergies: [] },
    { id: 'n', name: 'Naomi', diet: 'Veg' as const, allergies: ['nuts' as const] },
  ];
  it('says everyone is happy when the lowest score is 70+', () => {
    expect(shareReason(d('Dal Makhani'), people, { a: 72, n: 81 })).toBe("Everyone scores 70%+ · Safe for Naomi's nuts allergy");
  });
  it('names the top fan when scores are uneven', () => {
    expect(shareReason(d('Paneer Tikka'), people, { a: 90, n: 50 })).toBe("Top pick for Anil · Safe for Naomi's nuts allergy");
  });
  it('mentions a strict diet when nobody has an allergy', () => {
    const p2 = [people[0], { ...people[1], allergies: [] }];
    expect(shareReason(d('Dal Makhani'), p2, { a: 50, n: 60 })).toBe("Works for Naomi's Veg diet");
  });
  it('says "your" for the viewer', () => {
    const p3 = [{ ...people[1], id: 'n', name: 'you' }, people[0]];
    expect(shareReason(d('Dal Makhani'), p3, { a: 90, n: 50 })).toBe('Top pick for Anil · Safe for your nuts allergy');
  });
  it('alone, falls back to a personal line', () => {
    expect(shareReason(d('Dal Makhani'), [people[0]], { a: 40 })).toBe('Suits your passport');
  });
});

import { allergensFor } from './match.ts';
describe('allergensFor', () => {
  it('only asks about allergens the diet can still meet', () => {
    expect(allergensFor('Non-veg', ['nuts', 'shellfish', 'egg'])).toEqual(['nuts', 'shellfish', 'egg']);
    expect(allergensFor('Egg', ['nuts', 'shellfish', 'egg'])).toEqual(['nuts', 'egg']);
    expect(allergensFor('Veg', ['nuts', 'shellfish', 'egg'])).toEqual(['nuts']);
    expect(allergensFor('Jain', ['nuts', 'shellfish', 'egg'])).toEqual(['nuts']);
  });
});
