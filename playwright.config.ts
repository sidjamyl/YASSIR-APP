import { defineConfig, devices } from '@playwright/test';
import path from 'path';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false, // Sequential to avoid data conflicts
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1, // Single worker to maintain data consistency
  reporter: [
    ['html', { open: 'never' }],
    ['list'],
  ],
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },

  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },

  projects: [
    // Auth setup — runs once before all tests
    {
      name: 'admin-setup',
      testMatch: /admin\.setup\.ts/,
    },
    {
      name: 'manager-setup',
      testMatch: /manager\.setup\.ts/,
      dependencies: ['admin-setup'],
    },
    // Main test suite
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        storageState: path.join(__dirname, '.auth/admin.json'),
      },
      dependencies: ['admin-setup'],
      testIgnore: /manager\.|passeport\.|\.setup\.ts/,
    },
    // Manager-specific tests
    {
      name: 'manager-tests',
      use: {
        ...devices['Desktop Chrome'],
        storageState: path.join(__dirname, '.auth/manager.json'),
      },
      dependencies: ['manager-setup'],
      testMatch: /manager\./,
    },
  ],

  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
