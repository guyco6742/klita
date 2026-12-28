import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e', workers: 1, globalSetup: './tests/e2e/reset.ts',
  use: { baseURL: 'http://localhost:8799', locale: 'he-IL', launchOptions: { executablePath: process.env.CHROME_PATH } },
  projects: [{ name: 'phone', use: { ...devices['Pixel 7'] } }, { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testMatch: /flow/ }],
  webServer: { command: 'npm run build && npm run db:local && node scripts/seed.mjs --example && npx wrangler dev --port 8799 --var INVITE_CODE:GAZIT-DEV', url: 'http://localhost:8799', timeout: 120_000, reuseExistingServer: !process.env.CI },
})
