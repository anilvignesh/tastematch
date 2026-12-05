import { defineConfig, devices } from '@playwright/test';

// Browser tests for every flow. A fresh server per run, so tables start empty.
const PORT = 8799;
export default defineConfig({
  testDir: 'e2e',
  workers: 1, // the restaurant view is shared by all tables, so tests run one at a time
  timeout: 60_000,
  expect: { timeout: 8_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: `http://localhost:${PORT}`, ...devices['Pixel 7'], reducedMotion: 'reduce', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: { command: `npm run build && PORT=${PORT} node server/index.ts`, url: `http://localhost:${PORT}/health`, reuseExistingServer: false, timeout: 120_000 },
});
