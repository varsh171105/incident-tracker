import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests: a real browser drives the React app, which talks to the
 * real Express API backed by an in-memory MongoDB (`npm run dev:demo`).
 *
 * First time only:  npx playwright install chromium
 * Run:              npm run test:e2e
 * README images:    npm run screenshots
 */
export default defineConfig({
  testDir: './e2e',
  workers: 1, // tests share one demo database
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
    // Set PW_CHANNEL=chrome to use an installed Google Chrome instead.
    channel: process.env.PW_CHANNEL,
  },
  projects: [
    {
      name: 'e2e',
      testIgnore: /screenshots\.spec\.js/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'screenshots',
      testMatch: /screenshots\.spec\.js/,
      use: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 },
    },
  ],
  webServer: {
    command: 'npm run dev:demo',
    // The API is the slower of the two to start, so wait for it.
    url: 'http://localhost:4000/api/health',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
