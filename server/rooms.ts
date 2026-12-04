/** Open tables by code. Tables nobody uses are deleted; a cap keeps a crowd from exhausting the server. */
interface Room<T> { table: T; last: number; conns: number }

export class Rooms<T> {
  private rooms = new Map<string, Room<T>>();
  private opts: { max: number; idleMs: number; make: (code: string) => T; drop: (table: T) => void };
  constructor(opts: { max: number; idleMs: number; make: (code: string) => T; drop: (table: T) => void }) { this.opts = opts; }

  get size() { return this.rooms.size; }
  has(code: string) { return this.rooms.has(code); }
  get(code: string) { return this.rooms.get(code)?.table; }
  all() { return [...this.rooms.values()].map((r) => r.table); }

  /** The table for a code, opened if new. Null when full and no empty table can make room. */
  open(code: string, now: number): T | null {
    const r = this.rooms.get(code);
    if (r) { r.last = now; return r.table; }
    if (this.rooms.size >= this.opts.max) {
      const idle = [...this.rooms.entries()].filter(([, x]) => x.conns === 0).sort((a, b) => a[1].last - b[1].last)[0];
      if (!idle) return null;
      this.remove(idle[0]);
    }
    const table = this.opts.make(code);
    this.rooms.set(code, { table, last: now, conns: 0 });
    return table;
  }

  /** Swap in a fresh table under the same code (laptop's New table). */
  replace(code: string, now: number): T | null {
    const conns = this.rooms.get(code)?.conns ?? 0;
    if (this.rooms.has(code)) this.remove(code);
    const t = this.open(code, now);
    const r = this.rooms.get(code);
    if (r) r.conns = conns;
    return t;
  }

  touch(code: string, now: number) { const r = this.rooms.get(code); if (r) r.last = now; }
  connect(code: string, delta: 1 | -1) { const r = this.rooms.get(code); if (r) r.conns = Math.max(0, r.conns + delta); }

  sweep(now: number) {
    for (const [code, r] of this.rooms) if (r.conns === 0 && now - r.last > this.opts.idleMs) this.remove(code);
  }

  private remove(code: string) {
    const r = this.rooms.get(code);
    if (!r) return;
    this.rooms.delete(code);
    this.opts.drop(r.table);
  }
}
