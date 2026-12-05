import { test, expect, joinAsGuest, staff, staffTable } from './helpers.ts';

test.describe('Restaurant view', () => {
  test('shows each table with an allergy alert', async ({ phone, browser }) => {
    const code = await joinAsGuest(await phone(), { name: 'Kabir', rules: ['No shellfish'] });
    const s = await staff(browser);
    await expect(staffTable(s, code).getByText(/Allergy alert: Kabir \(no shellfish\)/)).toBeVisible();
  });
});
