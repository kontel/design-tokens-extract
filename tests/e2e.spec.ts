import { test, expect } from '@playwright/test'

test('loads homepage successfully and has a title', async ({ page, baseURL }) => {
  const target = baseURL ?? 'http://localhost:3000'
  const response = await page.goto(target, { waitUntil: 'domcontentloaded' })

  expect(response, 'navigation should resolve with a response').toBeTruthy()
  expect(response!.ok(), `HTTP status should be OK, got ${response?.status()}`).toBeTruthy()

  const title = await page.title()
  expect(title.length, 'page title should not be empty').toBeGreaterThan(0)
})

