import { defineConfig, devices } from '@playwright/test';

const WEB = 'http://localhost:3100';
const API = 'http://localhost:4100';

export default defineConfig({
  testDir: './e2e',
  workers: 1, // Chrome can hang when several copies start at the same moment
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: WEB,
    ...devices['Desktop Chrome'],
    channel: 'chrome', // uses the installed Chrome, so no browser download is needed
    launchOptions: { timeout: 30_000 },
    trace: 'retain-on-failure',
  },
  webServer: [
    { command: 'node booking-api/server.js', url: `${API}/api/v1/resources`, env: { PORT: '4100', LOG_LEVEL: 'warn' } },
    {
      command: 'npx next start -p 3100',
      url: `${WEB}/api/health`,
      env: { API_BASE_URL: API, NEXTAUTH_URL: WEB, NEXTAUTH_SECRET: 'e2e-only-secret', LOG_LEVEL: 'warn' },
    },
  ],
});
