import { describe, expect, it } from 'vitest';
import { hunger } from './hunger.ts';
import { dishByName } from './menu.ts';

const line = (name: string, qty = 1) => ({ dishId: dishByName(name)!.id, qty });

describe('hunger meter', () => {
  // A portion = one person's share of a full meal. Mains and biryani count fully (serves × qty).
  // Starters, plain rice and breads are half a portion per serving; desserts and drinks count 0.
  // Breads and plain rice count only when the order has a main to eat them with.
  // Bands: under 0.8 per person Not enough, 0.8 to 1.3 About right, over 1.3 Plenty.
  const cases: [string, number, ReturnType<typeof line>[], number, string, number][] = [
    ['nothing yet', 3, [], 0, 'Not enough', 3],
    ['one curry for 3', 3, [line('Dal Makhani')], 0.67, 'Not enough', 1],
    // Naan with no curry has nothing to go with: a serves-2 starter (1 portion) + naan (0) for 3.
    ['a starter and one naan for 3', 3, [line('Prawn Koliwada'), line('Garlic Naan')], 0.33, 'Not enough', 2],
    ['a starter and naan for 1 is not plenty', 1, [line('Prawn Koliwada'), line('Butter Naan')], 1, 'About right', 0],
    ['curry and 2 naan for 3', 3, [line('Dal Makhani'), line('Butter Naan', 2)], 1, 'About right', 0],
    ['two curries and 4 naan for 3', 3, [line('Dal Makhani'), line('Butter Chicken'), line('Butter Naan', 4)], 2, 'Plenty', 0],
    ['biryani is a full meal', 2, [line('Chicken Dum Biryani')], 1, 'About right', 0],
    ['desserts do not make a meal', 2, [line('Gulab Jamun', 2)], 0, 'Not enough', 2],
    ['drinks do not fill you', 2, [line('Mango Lassi', 2)], 0, 'Not enough', 2],
  ];
  it.each(cases)('%s', (_n, people, lines, ratio, band, more) => {
    const h = hunger(lines, people);
    expect(Math.round(h.ratio * 100) / 100).toBe(ratio);
    expect(h.band).toBe(band);
    expect(h.morePortions).toBe(more);
  });
  it('flags bread or rice with no curry to go with', () => {
    expect(hunger([line('Prawn Koliwada'), line('Butter Naan')], 1).needsCurry).toBe(true);
    expect(hunger([line('Dal Makhani'), line('Butter Naan')], 1).needsCurry).toBe(false);
    expect(hunger([line('Chicken Dum Biryani')], 1).needsCurry).toBe(false);
  });
  it('flags curries with no bread or rice to eat them with', () => {
    expect(hunger([line('Palak Paneer'), line('Mutton Rogan Josh')], 1).needsSide).toBe(true);
    expect(hunger([line('Dal Makhani')], 2).needsSide).toBe(true);
    expect(hunger([line('Dal Makhani'), line('Butter Naan')], 1).needsSide).toBe(false);
    expect(hunger([line('Dal Makhani'), line('Jeera Rice')], 1).needsSide).toBe(false);
    expect(hunger([line('Dal Makhani'), line('Chicken Dum Biryani')], 2).needsSide).toBe(false);
    expect(hunger([line('Chicken Dum Biryani')], 1).needsSide).toBe(false);
    expect(hunger([line('Paneer Tikka')], 1).needsSide).toBe(false);
    expect(hunger([], 1).needsSide).toBe(false);
  });
  it('no people gives zero, not a crash', () => {
    expect(hunger([line('Dal Makhani')], 0)).toMatchObject({ ratio: 0, band: 'Not enough', morePortions: 0 });
  });
});
