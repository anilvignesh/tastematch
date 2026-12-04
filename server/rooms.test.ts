import { describe, it, expect } from 'vitest';
import { Rooms } from './rooms.ts';
import { codeIn, isCode, newCode } from '../shared/code.ts';

describe('table codes', () => {
  it('reads codes from phone and laptop paths; ZEST and look-alikes are not codes', () => {
    expect(codeIn('/t/abcd')).toBe('ABCD');
    expect(codeIn('/host/K7QX')).toBe(null);
    expect(codeIn('/host/KMQX')).toBe('KMQX');
    expect(codeIn('/t/ZEST')).toBe(null);
    expect(codeIn('/t/LOIA')).toBe(null);
    expect(isCode('ABC')).toBe(false);
  });
  it('never hands out a taken code', () => {
    const seq = [0, 0, 0, 0, 0.5, 0.5, 0.5, 0.5];
    let i = 0;
    expect(newCode((c) => c === 'AAAA', () => seq[i++])).not.toBe('AAAA');
  });
});

describe('rooms', () => {
  const make = (max = 3, idleMs = 1000) => {
    let made = 0, gone = 0;
    const r = new Rooms<{ n: number }>({ max, idleMs, make: () => ({ n: ++made }), drop: () => { gone++; } });
    return { r, made: () => made, gone: () => gone };
  };
  it('one table per code, the same table on every visit', () => {
    const { r } = make();
    const a = r.open('ABCD', 0)!;
    expect(r.open('ABCD', 10)).toBe(a);
    expect(r.open('BCDE', 10)).not.toBe(a);
    expect(r.size).toBe(2);
  });
  it('deletes a table nobody is connected to after the idle time', () => {
    const { r, gone } = make();
    r.open('ABCD', 0); r.open('BCDE', 0);
    r.connect('BCDE', +1);
    r.sweep(1500);
    expect(r.has('ABCD')).toBe(false);
    expect(r.has('BCDE')).toBe(true);
    expect(gone()).toBe(1);
  });
  it('activity keeps an empty table alive', () => {
    const { r } = make();
    r.open('ABCD', 0);
    r.touch('ABCD', 900);
    r.sweep(1500);
    expect(r.has('ABCD')).toBe(true);
  });
  it('when full, a new table replaces the oldest table nobody is connected to', () => {
    const { r } = make(2);
    r.open('ABCD', 0); r.open('BCDE', 5); r.connect('ABCD', +1);
    expect(r.open('CDEF', 10)).not.toBe(null);
    expect(r.has('BCDE')).toBe(false);
    expect(r.has('ABCD')).toBe(true);
  });
  it('when full and every table has people, no new table opens', () => {
    const { r } = make(1);
    r.open('ABCD', 0); r.connect('ABCD', +1);
    expect(r.open('BCDE', 10)).toBe(null);
  });
});
