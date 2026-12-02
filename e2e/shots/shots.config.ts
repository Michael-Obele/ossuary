import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

// Takes the first-run and sync screenshots. Run from the repo root after both apps are built:
//   SHOT_ROUND=r1 E2E_VISITS_PORT=5191 E2E_TALLY_PORT=5192 \
//     bunx playwright test -c e2e/shots/shots.config.ts
const root = join(import.meta.dirname, '../..');
const cached = '/home/node/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome';
const executablePath = process.env.CHROMIUM_PATH ?? (existsSync(cached) ? cached : undefined);
const visitsPort = process.env.E2E_VISITS_PORT ?? '5181';
const tallyPort = process.env.E2E_TALLY_PORT ?? '5182';

export default defineConfig({
  testDir: import.meta.dirname,
  testMatch: ['shots.ts', 'routes.ts'],
  workers: 1,
  reporter: 'list',
  timeout: 240_000,
  use: { launchOptions: executablePath ? { executablePath } : {} },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: `bunx vite preview --port ${visitsPort} --strictPort --host localhost`,
      cwd: join(root, 'apps/visits'),
      url: `http://localhost:${visitsPort}`,
      reuseExistingServer: false
    },
    {
      command: `bunx vite preview --port ${tallyPort} --strictPort --host localhost`,
      cwd: join(root, 'apps/tally'),
      url: `http://localhost:${tallyPort}`,
      reuseExistingServer: false
    }
  ]
});
