import { describe, expect, it } from 'vitest';
import { stillPicking } from './picking.ts';

const m = (id: string, over: { online?: boolean; friendOf?: string } = {}) => ({ id, name: id.toUpperCase(), online: over.online ?? true, friendOf: over.friendOf });
const line = (...by: string[]) => ({ dishId: 1, qty: 1, by });

describe('stillPicking', () => {
  it('names people on their own phone who added nothing to this round', () => {
    expect(stillPicking([m('a'), m('b'), m('c')], [line('a'), line('c')], 'a').map((x) => x.name)).toEqual(['B']);
  });
  it('never counts me, demo friends, or people who are offline', () => {
    expect(stillPicking([m('a'), m('f', { friendOf: 'a' }), m('z', { online: false })], [line('a')], 'a')).toEqual([]);
  });
  it('everyone is picking when the cart is empty', () => {
    expect(stillPicking([m('a'), m('b')], [], 'a').map((x) => x.id)).toEqual(['b']);
  });
});
