import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  testMatch: ['photoautomat-mobile.spec.ts', 'photoautomat-cat.spec.ts'],
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:3000',
    ...devices['iPhone 13'],
    browserName: 'webkit',
    screenshot: 'only-on-failure',
  },
});
