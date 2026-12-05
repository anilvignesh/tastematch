import { describe, expect, it } from 'vitest';
import { Table, cleanPassport, MAX_MEMBERS } from './table.ts';
import { dishByName } from '../shared/menu.ts';
import type { Passport } from '../shared/types.ts';

const P = (name: string, over: Partial<Passport> = {}): Passport => ({
  name, diet: 'Non-veg', allergies: [], heatMax: 2, persona: 'Fire Chaser', cuisines: [], explorer: 50, favourites: [], sources: [], orders: 0,
  dna: { spicy: .5, sweet: .5, umami: .5, tangy: .5, smoky: .5, creamy: .5 }, ...over,
});
const id = (n: string) => dishByName(n)!.id;

describe('cleanPassport', () => {
  it('drops junk and clamps values', () => {
    const p = cleanPassport({ name: '<b>Anil</b>', diet: 'Robot', allergies: ['nuts', 'glass'], heatMax: 9, dna: { spicy: 4, sweet: -1 } })!;
    expect(p.name).toBe('bAnilb');
    expect(p.diet).toBe('Non-veg');
    expect(p.allergies).toEqual(['nuts']);
    expect(p.heatMax).toBe(3);
    expect(p.dna.spicy).toBe(1);
    expect(p.dna.sweet).toBe(0);
  });
  it('rejects a passport with no name', () => { expect(cleanPassport({ name: '  ' })).toBeNull(); expect(cleanPassport('x')).toBeNull(); });
});

describe('Table', () => {
  it('joins people, gives duplicate names a number, caps at 8', () => {
    const t = new Table();
    t.join(P('Anil')); t.join(P('Anil'));
    expect(t.people().map((p) => p.name)).toEqual(['Anil', 'Anil 2']);
    for (let i = 0; i < 10; i++) t.join(P(`X${i}`));
    expect(t.size()).toBe(MAX_MEMBERS);
  });
  it('only you can remove yourself or the friend you added', () => {
    const t = new Table();
    const a = t.join(P('A'))!, b = t.join(P('B'))!;
    const f = t.join(P('Friend'), a)!;
    expect(t.remove(b, f)).toBe(false);
    expect(t.remove(a, f)).toBe(true);
    expect(t.remove(b, a)).toBe(false);
  });
  it('removing a person removes the friends they added', () => {
    const t = new Table();
    const a = t.join(P('A'))!; t.join(P('F'), a);
    t.remove(a, a);
    expect(t.size()).toBe(0);
  });
  it('blocks adding a dish you cannot eat', () => {
    const t = new Table();
    const v = t.join(P('V', { diet: 'Veg' }))!;
    expect(t.setCart(v, id('Butter Chicken'), 1)).toBe(false);
    expect(t.setCart(v, id('Dal Makhani'), 2)).toBe(true);
    expect(t.view(v).cart).toEqual([{ dishId: id('Dal Makhani'), qty: 2, by: [v] }]);
  });
  it('sends one numbered order with the right total and empties the cart', () => {
    const t = new Table(() => 1000);
    const a = t.join(P('A'))!;
    t.setCart(a, id('Butter Naan'), 3); t.setCart(a, id('Dal Makhani'), 1);
    const o = t.send(a)!;
    expect(o).toMatchObject({ number: 101, total: 80 * 3 + 380, sentAt: 1000, seen: false, served: false });
    expect(t.view(a).cart).toEqual([]);
    expect(t.send(a)).toBeNull();
  });
  it('serves only after the kitchen has seen it, and logs it', () => {
    const t = new Table();
    const a = t.join(P('Anil'))!;
    t.setCart(a, id('Butter Naan'), 1); const o = t.send(a)!;
    t.served(o.number);
    expect(t.allOrders()[0].served).toBe(false);
    t.seen(o.number); t.served(o.number);
    expect(t.allOrders()[0].served).toBe(true);
    expect(t.view(a).events.at(-1)!.text).toBe(`Order #${o.number} is on your table`);
  });
  it('never lets someone rate a dish they cannot eat', () => {
    const t = new Table();
    const a = t.join(P('A'))!, v = t.join(P('V', { diet: 'Veg' }))!;
    t.setCart(a, id('Butter Chicken'), 1); const o = t.send(a)!; t.seen(o.number); t.served(o.number);
    expect(t.rate(v, id('Butter Chicken'), -1)).toBe(false);
    expect(t.rate(a, id('Butter Chicken'), 1)).toBe(true);
  });
  it('logs live moments: joins, adds (not removals), sends and seen, keeping the last 20', () => {
    const t = new Table();
    const a = t.join(P('Anil'))!;
    t.setCart(a, id('Butter Naan'), 2); t.setCart(a, id('Butter Naan'), 1); t.setCart(a, id('Butter Naan'), 3);
    const o = t.send(a)!; t.seen(o.number);
    expect(t.view(a).events.map((e) => e.text)).toEqual([
      'Anil joined the table', 'Anil added Butter Naan', 'Anil added Butter Naan', `Anil sent order #${o.number} to the kitchen`, `The kitchen is cooking order #${o.number}`,
    ]);
    for (let i = 0; i < 30; i++) t.setCart(a, id('Butter Naan'), i + 1);
    expect(t.view(a).events).toHaveLength(20);
  });
  it('rates only dishes that were served', () => {
    const t = new Table();
    const a = t.join(P('A'))!;
    expect(t.rate(a, id('Butter Naan'), 1)).toBe(false);
    t.setCart(a, id('Butter Naan'), 1); const o = t.send(a)!;
    expect(t.rate(a, id('Butter Naan'), 1)).toBe(false); // sent, not eaten
    t.seen(o.number);
    expect(t.rate(a, id('Butter Naan'), 1)).toBe(false); // cooking, not eaten
    t.served(o.number);
    expect(t.rate(a, id('Butter Naan'), 1)).toBe(true);
    expect(t.view(a).ratings[id('Butter Naan')]).toEqual({ [a]: 1 });
  });
  it('view keys scores by member id and hides other people\'s secrets: no mobile, no sources', () => {
    const t = new Table();
    const a = t.join(P('A', { sources: ['Zomato'] }))!;
    const v = t.view(a);
    expect(v.me).toBe(a);
    expect(Object.keys(v.menu.share[0].scores)).toEqual([a]);
    expect(JSON.stringify(v)).not.toContain('Zomato');
  });
});
