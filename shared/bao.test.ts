import { describe, expect, it } from 'vitest';
import { parseWish, rankForWish } from './bao.ts';
import { MENU } from './menu.ts';
import type { Passport } from './types.ts';

const p: Passport = { name: 'A', diet: 'Non-veg', allergies: [], heatMax: 3, persona: '', cuisines: [], explorer: 50, favourites: [], sources: [], orders: 0, dna: { spicy: .5, sweet: .5, umami: .5, tangy: .5, smoky: .5, creamy: .5 } };

describe('parseWish', () => {
  it('reads creamy, not too spicy', () => {
    const w = parseWish('something creamy, not too spicy');
    expect(w.want).toContain('creamy');
    expect(w.want).not.toContain('spicy');
    expect(w.maxHeat).toBe(1);
    expect(w.chips).toEqual(['Not spicy', 'Creamy']);
  });
  it('reads light veg under 300', () => {
    const w = parseWish('Light veg under 300');
    expect(w).toMatchObject({ veg: true, light: true, maxPrice: 300 });
  });
  it('non veg is not veg', () => { expect(parseWish('non veg starter').veg).toBeUndefined(); });
  it('reads a course and extra spicy', () => {
    const w = parseWish('a really spicy main');
    expect(w.minHeat).toBe(2);
    expect(w.course).toBe('Mains');
  });
  it('ignores words it does not know', () => { expect(parseWish('hmm whatever you think').chips).toEqual([]); });
});

describe('rankForWish', () => {
  it('every result obeys the wish', () => {
    const r = rankForWish(p, parseWish('creamy not too spicy veg under 400'), MENU);
    expect(r.length).toBeGreaterThan(0);
    for (const x of r) { expect(x.dish.diet).toBe('veg'); expect(x.dish.heat).toBeLessThanOrEqual(1); expect(x.dish.price).toBeLessThanOrEqual(400); }
    expect(r[0].dish.taste.creamy).toBeGreaterThanOrEqual(0.5);
  });
  it('a general wish never suggests a drink, and a dessert only when sweet is asked', () => {
    const general = rankForWish(p, parseWish('light veg under 300'), MENU);
    expect(general.length).toBeGreaterThan(0);
    expect(general.every((x) => x.dish.course !== 'Drinks' && x.dish.course !== 'Desserts')).toBe(true);
    expect(rankForWish(p, parseWish('something sweet'), MENU)[0].dish.course).toBe('Desserts');
  });
  it('never breaks the person\'s allergy rules', () => {
    const r = rankForWish({ ...p, allergies: ['dairy'] }, parseWish('creamy'), MENU);
    expect(r.every((x) => !x.dish.allergens.includes('dairy'))).toBe(true);
  });
});
