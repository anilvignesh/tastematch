import { test, expect, joinAsGuest, seated } from './helpers.ts';

test.describe('Connection', () => {
  test('edge: a dropped connection shows Reconnecting, then rejoins the same seat', async ({ phone }) => {
    const p = await phone();
    let opens = 0;
    await p.routeWebSocket(/\/ws/, (ws) => {
      const server = ws.connectToServer();
      if (++opens === 2) setTimeout(() => { server.close(); ws.close(); }, 500); // drop the seated connection once
    });
    await joinAsGuest(p, { name: 'Anil' });
    await p.reload(); // second connection, which we drop
    await expect(p.getByText(/Reconnecting/)).toBeVisible();
    await expect(p.getByText(/Reconnecting/)).toBeHidden({ timeout: 15_000 });
    await seated(p);
    await expect(p.getByText('1/8')).toBeVisible();
  });
});
