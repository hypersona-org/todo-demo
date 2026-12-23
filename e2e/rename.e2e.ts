import { expect, test, type Page } from '@playwright/test'

// The connected page with its to-dos kept in memory: these two stand in for the SDK's modules.
const SDK = `export class OAuthError extends Error {}
export class OAuthSession extends EventTarget { connection() { return { name: 'Personal', storage: 'https://pod.example/p/one/storage' } } disconnect() {} }
export const createClient = () => ({})`
const SYNC = `const rows = new Map(['Pay the rent', 'Water the plants', 'Call the plumber'].map((name, at) =>
  ['todo-' + at, { key: 'todo-' + at, data: { name, actionStatus: 'PotentialActionStatus', dateCreated: '2026-12-0' + (at + 1) + 'T09:00:00Z' } }]))
const listeners = new Set()
const changed = () => listeners.forEach((listener) => listener())
const known = (key) => { if (!rows.has(key)) throw new Error('No to-do ' + key); return rows.get(key) }
const listen = (listener) => listeners.add(listener)
export const openSync = () => window.todos = {
  rows: { get toArray() { return [...rows.values()] }, subscribeChanges: listen }, onStatus: listen, ready: Promise.resolve(),
  currentKey: (key) => key, status: () => 'synced', pending: () => 0, retryNow() {}, async disconnect() {}, insert() {},
  update(key, patch) { const row = known(key); rows.set(key, { ...row, data: { ...row.data, ...patch } }); changed() },
  remove(key) { known(key); rows.delete(key); changed() },
}`

/** Opens the page and starts renaming "Pay the rent" to "Pay the landlord", without leaving the field. */
async function renaming(page: Page) {
  const script = (body: string) => ({ contentType: 'text/javascript', body })
  await page.route(/\/deps\/@hypersona-org_sdk\.js/, (route) => route.fulfill(script(SDK)))
  await page.route(/\/deps\/@hypersona-org_sdk_sync\.js/, (route) => route.fulfill(script(SYNC)))
  await page.goto('/')
  await page.getByRole('button', { name: 'Pay the rent', exact: true }).click()
  await page.getByLabel('Rename Pay the rent').fill('Pay the landlord')
}
const name = (page: Page, text: string) => page.getByRole('button', { name: text, exact: true })

test('a press on Delete during a rename deletes', async ({ page }) => {
  await renaming(page)
  await name(page, 'Delete Water the plants').click()
  await expect(name(page, 'Water the plants')).toHaveCount(0)
  await expect(name(page, 'Pay the landlord')).toBeVisible()
})

test('a press on the checkbox of the to-do being renamed ticks it', async ({ page }) => {
  await renaming(page)
  await page.getByRole('checkbox').first().click()
  await expect(page.getByLabel('Done: Pay the landlord')).toBeChecked()
})

test('a press on another name during a rename opens that one', async ({ page }) => {
  await renaming(page)
  await name(page, 'Call the plumber').click()
  await expect(page.getByLabel('Rename Call the plumber')).toBeFocused()
  await expect(name(page, 'Pay the landlord')).toBeVisible()
})

test('a to-do removed elsewhere during its rename leaves the page', async ({ page }) => {
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await renaming(page)
  await page.evaluate(() => (window as unknown as { todos: { remove(key: string): void } }).todos.remove('todo-0'))
  await expect(page.getByRole('listitem').filter({ has: page.getByRole('checkbox') })).toHaveCount(2)
  await expect(page.getByLabel('Rename Pay the rent')).toHaveCount(0)
  expect(errors).toEqual([])
})
