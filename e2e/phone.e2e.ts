import { expect, test } from '@playwright/test'

// Laurens, 5 Dec 2026: the installed apps zoomed in on a double tap on a phone. Every element takes
// touch-action: manipulation, which turns off double-tap zoom and the tap delay but keeps pinch zoom. (The Connect
// button draws in its own shadow root; there the page's value applies through its host element.)
test('a double tap does not zoom the page, and pinch zoom stays allowed', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('a:visible, button:visible').first()).toBeVisible()
  const found = await page.evaluate((selectors) => Object.fromEntries(selectors.flatMap((s) => {
    const el = document.querySelector(s)
    return el ? [[s, getComputedStyle(el).touchAction]] : []
  })), ['html', 'body', 'main', '#app', 'h1', 'h2', 'p', 'a', 'button'])
  expect(Object.keys(found).length).toBeGreaterThan(3)
  for (const [selector, touchAction] of Object.entries(found)) expect(touchAction, selector).toBe('manipulation')
  const viewport = await page.locator('meta[name="viewport"]').getAttribute('content')
  expect(viewport).not.toMatch(/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\D|$)/)
})

// The Connect button says why connecting failed. The page adds a note only when it knows better: when it is offline.
test('a failed connect shows one reason, not two', async ({ page, context }) => {
  await page.route('https://app.hypersona.org/**', (route) => route.abort())
  await page.goto('/')
  const connect = page.getByRole('button', { name: 'Connect with Hypersona' }).first()
  await connect.click()
  await expect(page.locator('hypersona-connect').first()).toContainText('did not answer')
  await expect(page.getByRole('status').filter({ hasText: /./ })).toHaveCount(0)
  await context.setOffline(true)
  await connect.click()
  await expect(page.getByText('You’re offline. Connect again when you’re back online.')).toBeVisible()
  await expect(page.locator('hypersona-connect').first()).not.toContainText('did not answer')
})
