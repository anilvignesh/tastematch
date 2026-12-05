import { test, expect, buildPassport } from './helpers.ts';

test.describe('Food passport', () => {
  test('build from delivery apps, see the reveal, and keep it after a refresh', async ({ phone }) => {
    const p = await phone();
    await p.goto('/');
    await p.getByRole('button', { name: 'Build my passport' }).click();
    await buildPassport(p, { name: 'Anil', allergies: ['Peanuts'] });
    await expect(p.getByText('TasteMatch passport')).toBeVisible();
    await expect(p.getByText(/from Zomato, Swiggy/)).toBeVisible();
    await p.getByRole('button', { name: 'Done' }).click();
    await p.reload();
    await expect(p.getByText('Open a table').first()).toBeVisible();
  });

  test('edge: a wrong code shows an error and lets you retry', async ({ phone }) => {
    const p = await phone();
    await p.goto('/');
    await p.getByRole('button', { name: 'Build my passport' }).click();
    await p.getByLabel('Mobile number').fill('9876543210');
    await p.getByRole('button', { name: 'Send code' }).click();
    await p.getByLabel('4-digit code').fill('1111');
    await expect(p.getByRole('alert').filter({ hasText: 'match' })).toBeVisible();
    await expect(p.getByRole('alert')).not.toContainText('2894');
    await expect(p.getByLabel('4-digit code')).toBeVisible();
    await p.getByLabel('4-digit code').fill('2894');
    await expect(p.getByPlaceholder('Naomi')).toBeVisible();
  });

  test('the keyboard Go key sends the code, 4 digits verify on their own, Go moves past the name', async ({ phone }) => {
    const p = await phone();
    await p.goto('/');
    await p.getByRole('button', { name: 'Build my passport' }).click();
    await p.getByLabel('Mobile number').fill('9876543210');
    await p.getByLabel('Mobile number').press('Enter');
    await p.getByLabel('4-digit code').pressSequentially('2894');
    await expect(p.getByRole('status').filter({ hasText: 'Verified' })).toBeVisible();
    await p.getByPlaceholder('Naomi').fill('Anil');
    await p.getByPlaceholder('Naomi').press('Enter');
    await expect(p.getByRole('button', { name: /No order history/ })).toBeVisible();
  });

  test('edge: Go on a short number does nothing', async ({ phone }) => {
    const p = await phone();
    await p.goto('/');
    await p.getByRole('button', { name: 'Build my passport' }).click();
    await p.getByLabel('Mobile number').fill('98765');
    await p.getByLabel('Mobile number').press('Enter');
    await expect(p.getByLabel('Mobile number')).toBeVisible();
    await expect(p.getByLabel('4-digit code')).toHaveCount(0);
  });

  test('edge: no order history gives a 6-dish taste test instead', async ({ phone }) => {
    const p = await phone();
    await p.goto('/');
    await p.getByRole('button', { name: 'Build my passport' }).click();
    await buildPassport(p, { name: 'Priya', tasteTest: true, diet: 'Jain' });
    await expect(p.getByText(/from a taste test/)).toBeVisible();
  });

  test('the food rules screen hides shellfish and egg once you pick Veg', async ({ phone }) => {
    const p = await phone();
    await p.goto('/');
    await p.getByRole('button', { name: 'Build my passport' }).click();
    await p.getByLabel('Mobile number').fill('9876543210');
    await p.getByRole('button', { name: 'Send code' }).click();
    await p.getByLabel('4-digit code').fill('2894');
    await p.getByPlaceholder('Naomi').fill('Veena');
    await p.getByRole('button', { name: 'Next' }).click();
    await p.getByRole('button', { name: 'Build my passport' }).click();
    await expect(p.getByText('Last bit')).toBeVisible({ timeout: 15_000 });
    await expect(p.getByRole('button', { name: 'Shellfish', exact: true })).toBeVisible();
    await p.getByRole('button', { name: 'Veg', exact: true }).click();
    await expect(p.getByRole('button', { name: 'Shellfish', exact: true })).toHaveCount(0);
    await expect(p.getByRole('button', { name: 'Egg', exact: true })).toHaveCount(0);
    await expect(p.getByRole('button', { name: 'Eggetarian' })).toBeVisible();
  });
});

test.describe('Delete my data', () => {
  test('needs a warning and typing DELETE before anything is removed', async ({ phone }) => {
    const p = await phone();
    await p.goto('/');
    await p.getByRole('button', { name: 'Build my passport' }).click();
    await buildPassport(p, { name: 'Anil' });
    await p.getByRole('button', { name: 'Done' }).click();
    await p.getByRole('button', { name: 'Delete my data' }).click();
    const sheet = p.getByRole('dialog');
    await expect(sheet).toContainText('cannot be undone');
    const confirm = sheet.getByRole('button', { name: 'Delete forever' });
    await expect(confirm).toBeDisabled();
    await sheet.getByLabel('Type DELETE to confirm').fill('delete');
    await expect(confirm).toBeDisabled();
    await sheet.getByRole('button', { name: 'Keep my data' }).click();
    await expect(sheet).toBeHidden();
    await expect(p.getByText('TasteMatch passport')).toBeVisible();
    await p.getByRole('button', { name: 'Delete my data' }).click();
    await p.getByRole('dialog').getByLabel('Type DELETE to confirm').fill('DELETE');
    await p.getByRole('dialog').getByRole('button', { name: 'Delete forever' }).click();
    await expect(p.getByRole('button', { name: 'Build my passport' })).toBeVisible();
    await p.reload();
    await expect(p.getByRole('button', { name: 'Build my passport' })).toBeVisible();
  });
});

test.describe('Log out', () => {
  test('keeps the passport: logging back in with the same number brings it back', async ({ phone }) => {
    const p = await phone();
    await p.goto('/');
    await p.getByRole('button', { name: 'Build my passport' }).click();
    await buildPassport(p, { name: 'Anil' });
    await p.getByRole('button', { name: 'Done' }).click();
    await p.getByRole('button', { name: 'Log out' }).click();
    await p.getByRole('button', { name: 'Build my passport' }).click();
    await p.getByLabel('Mobile number').fill('9876543210');
    await p.getByLabel('Mobile number').press('Enter');
    await p.getByLabel('4-digit code').fill('2894');
    await expect(p.getByText('TasteMatch passport')).toBeVisible();
    await expect(p.getByRole('button', { name: 'Log out' })).toBeVisible();
  });

  test('a different number starts fresh, and Delete my data removes the saved passport', async ({ phone }) => {
    const p = await phone();
    await p.goto('/');
    await p.getByRole('button', { name: 'Build my passport' }).click();
    await buildPassport(p, { name: 'Anil' });
    await p.getByRole('button', { name: 'Done' }).click();
    await p.getByRole('button', { name: 'Delete my data' }).click();
    await p.getByRole('dialog').getByLabel('Type DELETE to confirm').fill('DELETE');
    await p.getByRole('dialog').getByRole('button', { name: 'Delete forever' }).click();
    await p.getByRole('button', { name: 'Build my passport' }).click();
    await p.getByLabel('Mobile number').fill('9876543210');
    await p.getByLabel('Mobile number').press('Enter');
    await p.getByLabel('4-digit code').fill('2894');
    await expect(p.getByPlaceholder('Naomi')).toBeVisible();
  });
});
