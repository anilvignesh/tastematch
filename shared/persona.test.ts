import { describe, expect, it } from 'vitest';
import { PERSONAS, buildPassport, simulateOrders } from './imports.ts';

const passport = (seed: string) => buildPassport({ name: 'x', orders: simulateOrders(seed, ['Zomato', 'Swiggy']), diet: 'Non-veg', allergies: [], heatMax: 2, sources: ['Zomato'] });

describe('taste profile (persona)', () => {
  // Six archetypes are picked evenly, so each of the six profiles should show up for a fair share of people.
  it('every one of the six profiles shows up for at least 8% of 600 simulated people', () => {
    const count: Record<string, number> = {};
    for (let i = 0; i < 600; i++) { const p = passport('user-' + i); count[p.persona] = (count[p.persona] ?? 0) + 1; }
    for (const name of Object.values(PERSONAS)) expect(count[name] ?? 0, name).toBeGreaterThanOrEqual(48);
  });

  it('names what stands out against the menu, not what every curry has', () => {
    const fire = buildPassport({ name: 'x', diet: 'Non-veg', allergies: [], heatMax: 3, sources: [], orders: [
      { dish: 'Chicken 65', cuisine: 'South Indian', times: 6 }, { dish: 'Prawn Ghee Roast', cuisine: 'Mangalorean', times: 6 },
    ] });
    expect(fire.persona).toBe('Fire Chaser');
  });
});
