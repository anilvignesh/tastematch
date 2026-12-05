import { test as base, expect, type Browser, type Page } from '@playwright/test';

/** `phone()` opens a new phone (its own browser profile). Every test fails if any phone hits a page error. */
export const test = base.extend<{ phone: (opts?: { mic?: boolean }) => Promise<Page> }>({
  phone: async ({ browser }, use) => {
    const errors: string[] = [];
    const make = async ({ mic = true }: { mic?: boolean } = {}) => {
      const ctx = await browser.newContext({ ...(base.info().project.use as object), permissions: mic ? ['microphone'] : [] });
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errors.push(e.message));
      return p;
    };
    await use(make);
    expect(errors, 'page errors').toEqual([]);
  },
});
export { expect };

export const seated = (p: Page) => expect(p.getByRole('navigation', { name: 'Table sections' })).toBeVisible();
export const tab = (p: Page, name: 'Table' | 'Menu' | 'Order') => p.getByRole('navigation', { name: 'Table sections' }).getByRole('button', { name: new RegExp(`^${name}`) }).click();
export const codeOf = (p: Page) => p.url().match(/\/t\/([A-Z]{4})/)![1];

type Vibe = 'Bring the heat' | 'Comfort food' | 'Fresh and tangy' | 'Sweet tooth';
/** Scan the QR as a guest: optional name and food rules, then a vibe. Picking the vibe seats you. */
export async function joinAsGuest(p: Page, { code = 'demo', name, vibe = 'Comfort food', rules = [] }: { code?: string; name?: string; vibe?: Vibe; rules?: string[] } = {}) {
  await p.goto(`/t/${code}`);
  if (name) await p.getByPlaceholder('Guest').fill(name);
  for (const r of rules) await p.getByRole('group', { name: /Food rules/ }).getByRole('button', { name: r, exact: true }).click();
  await p.getByRole('button', { name: new RegExp(vibe) }).click();
  await seated(p);
  return codeOf(p);
}

/** The full food passport: phone, code, name, apps or taste test, food rules, reveal. */
export async function buildPassport(p: Page, { name = 'Anil', tasteTest = false, diet, allergies = [] }: { name?: string; tasteTest?: boolean; diet?: string; allergies?: string[] } = {}) {
  await p.getByLabel('Mobile number').fill('9876543210');
  await p.getByRole('button', { name: 'Send code' }).click();
  await p.getByLabel('4-digit code').fill('2894');
  await p.getByRole('button', { name: 'Verify' }).click();
  await p.getByPlaceholder('Naomi').fill(name);
  await p.getByRole('button', { name: 'Next' }).click();
  if (tasteTest) {
    await p.getByRole('button', { name: /No order history/ }).click();
    for (let i = 0; i < 6; i++) await p.getByRole('button', { name: /Love it/ }).first().click();
  } else {
    await p.getByRole('button', { name: 'Build my passport' }).click();
  }
  await expect(p.getByText('Last bit')).toBeVisible({ timeout: 15_000 });
  if (diet) await p.getByRole('button', { name: diet, exact: true }).click();
  for (const a of allergies) await p.getByRole('button', { name: a, exact: true }).click();
  await p.getByRole('button', { name: 'Show my passport' }).click();
}

export async function addDemoFriends(p: Page, n: number) {
  for (let i = 0; i < n; i++) { await p.getByRole('button', { name: 'Add a demo friend' }).click(); await expect(p.getByRole('button', { name: /^Remove /})).toHaveCount(i + 1); }
}

/** The restaurant laptop. */
export async function staff(browser: Browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const s = await ctx.newPage(); await s.goto('/staff'); return s;
}
export const staffTable = (s: Page, code: string) => s.locator('article').filter({ has: s.getByRole('heading', { name: `Table ${code}` }) });
