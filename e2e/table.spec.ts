import { test, expect, joinAsGuest, addDemoFriends, tab } from './helpers.ts';

test.describe('The table', () => {
  test('a second phone joining shows up live on the first', async ({ phone }) => {
    const a = await phone(), b = await phone();
    const code = await joinAsGuest(a, { name: 'Anil' });
    await joinAsGuest(b, { code, name: 'Meera' });
    await expect(a.getByText('Meera', { exact: true }).first()).toBeVisible();
    await expect(a.getByText('2/8')).toBeVisible();
  });

  test('only the person who added a demo friend can remove them', async ({ phone }) => {
    const a = await phone(), b = await phone();
    const code = await joinAsGuest(a, { name: 'Anil' });
    await addDemoFriends(a, 1);
    await joinAsGuest(b, { code, name: 'Meera' });
    await expect(b.getByRole('button', { name: /^Remove / })).toHaveCount(0);
    await a.getByRole('button', { name: /^Remove / }).click();
    await expect(a.getByText('2/8')).toBeVisible();
  });

  test('leaving the table takes you home and frees your seat, demo friends too', async ({ phone }) => {
    const a = await phone(), b = await phone();
    const code = await joinAsGuest(a, { name: 'Anil' });
    await joinAsGuest(b, { code, name: 'Meera' });
    await addDemoFriends(b, 1);
    await expect(a.getByText('3/8')).toBeVisible();
    await b.getByRole('button', { name: /Leave this table/ }).click();
    await expect(b).toHaveURL(/\/$/);
    await expect(a.getByText('1/8')).toBeVisible();
  });

  test('edge: eating alone still opens a menu', async ({ phone }) => {
    const a = await phone();
    await joinAsGuest(a);
    await a.getByRole('button', { name: 'Show our menu →' }).click();
    await expect(a.getByRole('heading', { name: /Full menu/ })).toBeVisible();
  });

  test('diet tags show on seats, and hidden dishes are counted', async ({ phone }) => {
    const a = await phone();
    await joinAsGuest(a, { rules: ['Jain', 'No dairy'] });
    await expect(a.getByText('JAIN')).toBeVisible();
    await expect(a.getByText('NO DAIRY')).toBeVisible();
    await tab(a, 'Menu');
    await expect(a.getByText(/\d+ hidden/).first()).toBeVisible();
  });
});
