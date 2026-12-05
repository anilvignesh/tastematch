import { test, expect, joinAsGuest, seated, addDemoFriends } from './helpers.ts';

test.describe('Join as a guest', () => {
  test('picking a vibe seats the guest straight away, with their food rules', async ({ phone }) => {
    const p = await phone();
    await joinAsGuest(p, { name: 'Asha', vibe: 'Bring the heat', rules: ['Veg', 'No nuts'] });
    await expect(p.getByText('NO NUTS')).toBeVisible();
    await expect(p.getByRole('button', { name: /Join with my passport/ })).toHaveCount(0);
  });

  test('a diet hides allergies it can never meet, and clears them', async ({ phone }) => {
    const p = await phone();
    await p.goto('/t/demo');
    const rules = p.getByRole('group', { name: /Food rules/ });
    await rules.getByRole('button', { name: 'No shellfish', exact: true }).click();
    await rules.getByRole('button', { name: 'Veg', exact: true }).click();
    await expect(rules.getByRole('button', { name: 'No shellfish' })).toHaveCount(0);
    await expect(rules.getByRole('button', { name: 'No egg' })).toHaveCount(0);
    await rules.getByRole('button', { name: 'Veg', exact: true }).click(); // undo Veg
    await expect(rules.getByRole('button', { name: 'No shellfish' })).toHaveAttribute('aria-pressed', 'false');
  });

  test('a vibe line follows the chosen diet', async ({ phone }) => {
    const p = await phone();
    await p.goto('/t/demo');
    await p.getByRole('group', { name: /Food rules/ }).getByRole('button', { name: 'Veg', exact: true }).click();
    await expect(p.getByRole('button', { name: /Bring the heat/ })).toContainText('Spicy, smoky, veg');
  });

  test('a guest who taps before the table has loaded is still seated', async ({ phone }) => {
    const p = await phone();
    await p.routeWebSocket(/\/ws/, async (ws) => { await new Promise((r) => setTimeout(r, 2500)); ws.connectToServer(); });
    await p.goto('/t/demo');
    await p.getByRole('button', { name: /Comfort food/ }).click();
    await seated(p);
  });

  test('a returning guest is offered "Join as a guest", not a passport', async ({ phone }) => {
    const p = await phone();
    await joinAsGuest(p);
    await p.goto('/t/demo'); // a new table, same phone
    await expect(p.getByRole('button', { name: 'Join as a guest' })).toBeVisible();
    await expect(p.getByText('Guest taste')).toBeVisible();
    await expect(p.getByText('Orders read')).toHaveCount(0);
  });

  test('edge: a full table takes no more people', async ({ phone }) => {
    const host = await phone();
    const code = await joinAsGuest(host, { name: 'Host' });
    await addDemoFriends(host, 4); // demo friends run out at 4
    for (let i = 0; i < 3; i++) await joinAsGuest(await phone(), { code });
    await expect(host.getByText('8/8')).toBeVisible();
    const late = await phone();
    await late.goto(`/t/${code}`);
    await late.getByRole('button', { name: /Comfort food/ }).click();
    await expect(late.getByRole('button', { name: 'This table is full' })).toBeDisabled();
  });
});
