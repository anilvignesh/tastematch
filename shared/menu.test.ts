import { describe, expect, it } from 'vitest';
import { MENU } from './menu.ts';

// Screens the menu for logical mistakes: a label that would show a dish to someone who must not eat it.
const has = (name: string, words: RegExp) => words.test(name.toLowerCase());
const bad = (pred: (d: (typeof MENU)[number]) => boolean) => MENU.filter(pred).map((d) => d.name);

describe('menu sanity', () => {
  it('veg dishes carry no egg or shellfish', () => {
    expect(bad((d) => d.diet === 'veg' && (d.allergens.includes('egg') || d.allergens.includes('shellfish')))).toEqual([]);
  });
  it('egg dishes carry no shellfish', () => {
    expect(bad((d) => d.diet === 'egg' && d.allergens.includes('shellfish'))).toEqual([]);
  });
  it('meat, fish and seafood names are non-veg', () => {
    expect(bad((d) => has(d.name, /chicken|mutton|lamb|fish|prawn|shrimp|crab|keema|meat/) && d.diet !== 'nonveg')).toEqual([]);
  });
  it('egg names are egg or non-veg', () => {
    expect(bad((d) => has(d.name, /\begg\b|omelette/) && d.diet === 'veg')).toEqual([]);
  });
  it('prawn, shrimp and crab carry shellfish', () => {
    expect(bad((d) => has(d.name, /prawn|shrimp|crab|lobster/) && !d.allergens.includes('shellfish'))).toEqual([]);
  });
  it('peanut dishes carry peanuts', () => {
    expect(bad((d) => has(d.name, /peanut/) && !d.allergens.includes('peanuts'))).toEqual([]);
  });
  it('paneer, butter, cream, lassi and milk sweets carry dairy', () => {
    expect(bad((d) => has(d.name, /paneer|butter|makhani|malai|lassi|kulfi|rasmalai|chaas|raita|kheer/) && !d.allergens.includes('dairy'))).toEqual([]);
  });
  it('wheat breads carry gluten', () => {
    expect(bad((d) => has(d.name, /naan|roti|paratha|kulcha|bhatura/) && !d.allergens.includes('gluten'))).toEqual([]);
  });
  it('jain dishes have no alcohol, and no dishes that usually hold potato', () => {
    expect(bad((d) => d.jain && has(d.name, /whisky|margarita|beer|wine|rum|gin|vodka|sangria|mojito|hara bhara|samosa|tikki|vada pav/))).toEqual([]);
  });
  it('jain dishes are veg with no onion or garlic', () => {
    expect(bad((d) => d.jain && (d.diet !== 'veg' || d.aroma.some((a) => /onion|garlic/.test(a)) || has(d.name, /onion|garlic|potato|aloo/)))).toEqual([]);
  });
  it('numbers are in range', () => {
    expect(bad((d) => d.heat < 0 || d.heat > 3 || d.serves < 1 || d.price <= 0 || d.rating < 1 || d.rating > 5)).toEqual([]);
  });
});
