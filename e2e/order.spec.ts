import { test, expect, joinAsGuest, addDemoFriends, tab, staff, staffTable } from './helpers.ts';

test.describe('Order, kitchen and ratings', () => {
  test('edge: an empty order shows one way back to the menu', async ({ phone }) => {
    const p = await phone();
    await joinAsGuest(p);
    await tab(p, 'Order');
    await expect(p.getByText('Nothing ordered yet')).toBeVisible();
  });

  test('edge: a starter and a naan is not a meal for 3', async ({ phone }) => {
    const p = await phone();
    await joinAsGuest(p);
    await addDemoFriends(p, 2);
    await tab(p, 'Menu');
    const full = p.locator('section[aria-labelledby="full-h"]');
    await full.getByRole('button', { name: 'Add Paneer Tikka' }).click();
    await full.getByRole('button', { name: 'Add Garlic Naan' }).click();
    await tab(p, 'Order');
    await expect(p.getByRole('group', { name: /Hunger meter/ })).toHaveAttribute('aria-label', 'Hunger meter: Not enough');
  });

  test('edge: a starter and naan for one is not Plenty, and asks for a curry', async ({ phone }) => {
    const p = await phone();
    await joinAsGuest(p, { vibe: 'Bring the heat' });
    await tab(p, 'Menu');
    const full = p.locator('section[aria-labelledby="full-h"]');
    await full.getByRole('button', { name: 'Add Prawn Koliwada' }).click();
    await full.getByRole('button', { name: 'Add Butter Naan' }).click();
    await tab(p, 'Order');
    const meter = p.getByRole('group', { name: /Hunger meter/ });
    await expect(meter).toHaveAttribute('aria-label', 'Hunger meter: About right');
    await expect(meter).toContainText('Naan and rice need a curry');
  });

  test('the hunger meter moves from Not enough to Plenty', async ({ phone }) => {
    const p = await phone();
    await joinAsGuest(p);
    await addDemoFriends(p, 2); // 3 people
    await tab(p, 'Menu');
    await p.locator('section[aria-labelledby="full-h"]').getByRole('button', { name: 'Add Dal Makhani' }).click(); // a curry fills 2
    await tab(p, 'Order');
    const meter = p.getByRole('group', { name: /Hunger meter/ });
    await expect(meter).toHaveAttribute('aria-label', 'Hunger meter: Not enough');
    await expect(meter).toContainText('Add about 1 more portion');
    await p.getByRole('button', { name: 'One more Dal Makhani' }).click(); // 4 portions for 3
    await expect(meter).toHaveAttribute('aria-label', 'Hunger meter: Plenty');
    await expect(meter).toContainText('No bread or rice yet');
  });

  test('sending warns when someone has not picked yet', async ({ phone }) => {
    const a = await phone(), b = await phone();
    const code = await joinAsGuest(a, { name: 'Anil' });
    await joinAsGuest(b, { code, name: 'Meera' });
    await tab(a, 'Menu');
    await a.getByRole('button', { name: /^Add ×\d+ · / }).first().click();
    await tab(a, 'Order');
    await a.getByRole('button', { name: /Send to kitchen/ }).click();
    await expect(a.getByRole('status').filter({ hasText: "Meera hasn't added anything yet." })).toBeVisible();
    await a.getByRole('button', { name: /Send anyway/ }).click();
    await expect(a.getByText(/Sent!/)).toBeVisible();
  });

  test('ratings open only once the food is served, and only for dishes you can eat', async ({ phone, browser }) => {
    const a = await phone(), v = await phone();
    const code = await joinAsGuest(a, { name: 'Anil', vibe: 'Bring the heat' });
    await joinAsGuest(v, { code, name: 'Veena', rules: ['Veg'] });
    await tab(a, 'Menu');
    await a.locator('section[aria-labelledby="full-h"]').getByRole('button', { name: 'Add Butter Chicken' }).click();
    await a.locator('section[aria-labelledby="full-h"]').getByRole('button', { name: 'Add Dal Makhani' }).click();
    await tab(v, 'Menu');
    await v.getByRole('button', { name: /^Add ×\d+ · / }).first().click();
    await tab(a, 'Order');
    await a.getByRole('button', { name: /Send to kitchen/ }).click();
    await expect(a.getByText(/Sent!/)).toBeVisible();

    const s = await staff(browser);
    const t = staffTable(s, code);
    await expect(t.getByText(/Allergy alert|Veena/).first()).toBeVisible();
    await t.getByRole('button', { name: 'Mark seen' }).click();
    await expect(a.getByText('Cooking', { exact: true })).toBeVisible();
    await expect(a.getByRole('group', { name: /^Rate / })).toHaveCount(0);
    await expect(a.getByText('Rate it once the food is on your table.')).toBeVisible();

    await t.getByRole('button', { name: 'Mark served' }).click();
    await expect(a.getByText('Served', { exact: true })).toBeVisible();
    await expect(a.getByRole('group', { name: 'Rate Butter Chicken' })).toBeVisible();
    await tab(v, 'Order');
    await expect(v.getByRole('group', { name: 'Rate Dal Makhani' })).toBeVisible();
    await expect(v.getByRole('group', { name: 'Rate Butter Chicken' })).toHaveCount(0);
    await a.getByRole('group', { name: 'Rate Butter Chicken' }).getByRole('button', { name: 'Loved it' }).click();
    await expect(a.getByRole('group', { name: 'Rate Butter Chicken' }).getByRole('button', { name: 'Loved it' })).toHaveAttribute('aria-pressed', 'true');
  });
});
