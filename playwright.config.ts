import { defineConfig, devices } from '@playwright/test'
import fs from 'node:fs'

function getBaseURL(): string {
  if (process.env.BASE_URL && process.env.BASE_URL.trim().length > 0) {
    return process.env.BASE_URL.trim()
  }
  try {
    const fromFile = fs.readFileSync('./example-url.txt', 'utf-8').trim()
    if (fromFile) return fromFile
  } catch {}
  return 'http://localhost:3000'
}

export default defineConfig({
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: getBaseURL(),
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
})

