import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';

// The Chromium that Playwright 1.65 expects (chromium-1255) is not cached here, so the
// cached chromium-1248 build is used when present. Set CHROMIUM_PATH to override.
const cached = '/home/node/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome';
const executablePath = process.env.CHROMIUM_PATH ?? (existsSync(cached) ? cached : undefined);

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    trace: 'retain-on-failure',
    launchOptions: executablePath ? { executablePath } : {}
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'bunx vite preview --port 5181 --strictPort --host localhost',
      cwd: 'apps/visits',
      url: 'http://localhost:5181',
      reuseExistingServer: false,
      timeout: 60_000
    },
    {
      command: 'bunx vite preview --port 5182 --strictPort --host localhost',
      cwd: 'apps/tally',
      url: 'http://localhost:5182',
      reuseExistingServer: false,
      timeout: 60_000
    }
  ]
});
