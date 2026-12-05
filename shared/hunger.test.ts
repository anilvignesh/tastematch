import { describe, expect, it } from 'vitest';
import { hunger } from './hunger.ts';
import { dishByName } from './menu.ts';

const line = (name: string, qty = 1) => ({ dishId: dishByName(name)!.id, qty });

describe('hunger meter', () => {
  // Portions = dish serves × qty; drinks count 0. Ratio = portions per person.
  // Bands as in Swipe Menu: under 0.8 Not enough, 0.8 to 1.3 About right, over 1.3 Plenty.
  const cases: [string, number, ReturnType<typeof line>[], number, string, number][] = [
    ['nothing yet', 3, [], 0, 'Not enough', 3],
    ['one curry for 3', 3, [line('Dal Makhani')], 0.67, 'Not enough', 1],
    ['curry + 2 naan for 4', 4, [line('Dal Makhani'), line('Butter Naan', 2)], 1, 'About right', 0],
    ['exactly 0.8', 5, [line('Dal Makhani'), line('Paneer Tikka')], 0.8, 'About right', 0],
    ['1.33 is plenty', 3, [line('Dal Makhani'), line('Paneer Tikka')], 1.33, 'Plenty', 0],
    ['drinks do not fill you', 2, [line('Mango Lassi', 2)], 0, 'Not enough', 2],
  ];
  it.each(cases)('%s', (_n, people, lines, ratio, band, more) => {
    const h = hunger(lines, people);
    expect(Math.round(h.ratio * 100) / 100).toBe(ratio);
    expect(h.band).toBe(band);
    expect(h.morePortions).toBe(more);
  });
  it('no people gives zero, not a crash', () => {
    expect(hunger([line('Dal Makhani')], 0)).toMatchObject({ ratio: 0, band: 'Not enough', morePortions: 0 });
  });
});
