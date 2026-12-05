import { test, expect, joinAsGuest, addDemoFriends, tab } from './helpers.ts';

const wish = async (p: import('@playwright/test').Page, text: string) => {
  await p.getByRole('button', { name: 'Type instead' }).click();
  await p.getByLabel('Type what you want').fill(text);
  await p.getByRole('button', { name: 'Go' }).click();
};

test.describe('Ask Bao', () => {
  test('alone: a typed wish becomes chips and a pick you can add', async ({ phone }) => {
    const p = await phone();
    await joinAsGuest(p, { vibe: 'Bring the heat' });
    await tab(p, 'Menu');
    await p.getByRole('button', { name: /Ask Bao/ }).click();
    await expect(p.getByText("Who's asking?")).toHaveCount(0); // nobody needs a turn on my phone
    await wish(p, 'something creamy, not too spicy');
    await expect(p.getByText('Not spicy')).toBeVisible();
    await expect(p.getByText('Creamy', { exact: true })).toBeVisible();
    await p.getByRole('button', { name: 'See my picks' }).click();
    await p.getByRole('button', { name: /Add all to order/ }).click();
    await expect(p.getByText(/Your order/)).toBeVisible();
  });

  test('friends without a phone take turns on mine', async ({ phone }) => {
    const p = await phone();
    await joinAsGuest(p, { name: 'Anil' });
    await addDemoFriends(p, 1);
    await tab(p, 'Menu');
    await p.getByRole('button', { name: /Ask Bao/ }).click();
    await p.getByRole('button', { name: /^Me \+ / }).click();
    await wish(p, 'light veg under 300');
    await p.getByRole('button', { name: 'Next person' }).click();
    await p.getByRole('button', { name: /^I'm / }).click();
    await wish(p, 'something sweet for dessert');
    await p.getByRole('button', { name: 'See my picks' }).click();
    await expect(p.getByRole('heading', { name: /Everyone gets a match|Your pick/ })).toBeVisible();
  });

  test('edge: nothing matches, so Bao sends you back to the menu', async ({ phone }) => {
    const p = await phone();
    await joinAsGuest(p, { name: 'Priya', rules: ['Jain'] });
    await tab(p, 'Menu');
    await p.getByRole('button', { name: /Ask Bao/ }).click();
    await wish(p, 'fish curry under 50');
    await p.getByRole('button', { name: 'See my picks' }).click();
    await expect(p.getByText(/Nothing fits that wish/)).toBeVisible();
    await p.getByRole('button', { name: 'Back to the menu' }).click();
    await expect(p.getByRole('heading', { name: /Full menu/ })).toBeVisible();
  });

  test('edge: microphone blocked, Bao still works', async ({ phone }) => {
    const p = await phone({ mic: false });
    await joinAsGuest(p);
    await tab(p, 'Menu');
    await p.getByRole('button', { name: /Ask Bao/ }).click();
    await p.getByRole('button', { name: 'Tap to speak' }).click();
    await expect(p.getByText(/Mic unavailable here/)).toBeVisible({ timeout: 15_000 }); // permission never answered: falls back after 10 s
    await expect(p.getByRole('button', { name: /See my picks|Next person/ })).toBeVisible();
  });
});
