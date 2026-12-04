/** Table codes: 4 letters, no look-alikes (I, L, O). Any path that is not a code (for example /t/demo) opens a new table. */
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
export const DEMO_CODE = 'ZEST';

export const isCode = (s: string) => /^[A-HJKMNP-Z]{4}$/.test(s) && s !== DEMO_CODE;

export function newCode(taken: (c: string) => boolean, rand = Math.random): string {
  for (;;) {
    const c = Array.from({ length: 4 }, () => LETTERS[Math.floor(rand() * LETTERS.length)]).join('');
    if (isCode(c) && !taken(c)) return c;
  }
}

/** The code in /t/ABCD or /host/ABCD, upper-cased, or null. */
export function codeIn(pathname: string): string | null {
  const m = pathname.match(/^\/(?:t|host)\/([A-Za-z]{4})\/?$/);
  const c = m?.[1].toUpperCase() ?? '';
  return isCode(c) ? c : null;
}
