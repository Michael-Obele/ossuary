import { defineConfig } from '@playwright/test';

// Browser tests for the kit. The two-device e2e test has its own config at the repo root.
export default defineConfig({
  testDir: './test/browser',
  testMatch: '*.pw.ts',
  reporter: 'list',
  // Set when the Chromium build Playwright expects is not the one cached on this machine.
  use: { launchOptions: { executablePath: process.env.OSSUARY_CHROMIUM || undefined } }
});
