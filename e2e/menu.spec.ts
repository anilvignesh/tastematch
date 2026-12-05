import { test, expect, joinAsGuest, addDemoFriends, tab } from './helpers.ts';
import { MENU } from '../shared/menu.ts';

const notJain = MENU.filter((d) => !(d.diet === 'veg' && d.jain)).map((d) => d.name);

test.describe('Menu', () => {
  test('a Jain diner never sees a dish they cannot eat', async ({ phone }) => {
    const p = await phone();
    await joinAsGuest(p, { rules: ['Jain'] });
    await tab(p, 'Menu');
    await expect(p.getByText('Jain Veg Kurma').first()).toBeVisible();
    const text = await p.locator('body').innerText();
    expect(notJain.filter((n) => text.includes(n))).toEqual([]);
  });

  test('swipe a row right to add it, then undo', async ({ phone }) => {
    const p = await phone();
    await joinAsGuest(p);
    await addDemoFriends(p, 1);
    await tab(p, 'Menu');
    const row = p.locator('section[aria-labelledby="share-h"] .relative.overflow-hidden').first();
    await row.scrollIntoViewIfNeeded();
    const box = (await row.boundingBox())!;
    await p.mouse.move(box.x + 30, box.y + box.height / 2); await p.mouse.down();
    for (let i = 1; i <= 12; i++) await p.mouse.move(box.x + 30 + i * 14, box.y + box.height / 2);
    await p.mouse.up();
    await expect(p.getByRole('button', { name: 'Undo' })).toBeVisible();
    await expect(p.getByRole('navigation', { name: 'Table sections' })).toContainText('1');
    await p.getByRole('button', { name: 'Undo' }).click();
    await tab(p, 'Order');
    await expect(p.getByText('Nothing ordered yet')).toBeVisible();
  });

  test('the dish sheet adds a chosen quantity', async ({ phone }) => {
    const p = await phone();
    await joinAsGuest(p);
    await tab(p, 'Menu');
    await p.locator('section[aria-labelledby="full-h"]').getByText('Dal Makhani', { exact: true }).click();
    const sheet = p.getByRole('dialog');
    await sheet.getByRole('button', { name: 'One more' }).click();
    await sheet.getByRole('button', { name: /Add ·/ }).click();
    await expect(sheet).toBeHidden();
    await tab(p, 'Order');
    await expect(p.getByRole('listitem').filter({ hasText: 'Dal Makhani' })).toContainText('2');
  });

  test('a dish added on one phone appears on the other, with a toast', async ({ phone }) => {
    const a = await phone(), b = await phone();
    const code = await joinAsGuest(a, { name: 'Anil' });
    await joinAsGuest(b, { code, name: 'Meera' });
    await tab(b, 'Menu');
    await b.getByRole('button', { name: /^Add ×\d+ · / }).first().click();
    await expect(a.getByText(/Meera added/)).toBeVisible();
  });
});
