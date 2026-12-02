import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';

// The Chromium that Playwright 1.65 expects (chromium-1255) is not cached here, so the
// cached chromium-1248 build is used when present. Set CHROMIUM_PATH to override.
const cached = '/home/node/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome';
const executablePath = process.env.CHROMIUM_PATH ?? (existsSync(cached) ? cached : undefined);

// A port can be moved with E2E_VISITS_PORT or E2E_TALLY_PORT when a dev server holds it.
const visitsPort = process.env.E2E_VISITS_PORT ?? '5181';
const tallyPort = process.env.E2E_TALLY_PORT ?? '5182';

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
      command: `bunx vite preview --port ${visitsPort} --strictPort --host localhost`,
      cwd: 'apps/visits',
      url: `http://localhost:${visitsPort}`,
      reuseExistingServer: false,
      timeout: 60_000
    },
    {
      command: `bunx vite preview --port ${tallyPort} --strictPort --host localhost`,
      cwd: 'apps/tally',
      url: `http://localhost:${tallyPort}`,
      reuseExistingServer: false,
      timeout: 60_000
    }
  ]
});
