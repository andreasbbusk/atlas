import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openFilm } from './open.mjs'

test('the map opens from the ending, and closes back onto it', async (t) => {
  const page = await openFilm(t)
  await page.keyboard.press('End')
  await page.getByRole('button', { name: 'Explore the map' }).click()
  await page.getByText('Choose a world.').waitFor()
  const outer = page.getByRole('button', { name: 'Outer worlds' })
  await outer.click()
  assert.equal(await outer.getAttribute('aria-pressed'), 'true')
  await page.getByRole('button', { name: 'Inner worlds' }).click()
  await page.waitForTimeout(1500)
  await page.getByRole('button', { name: 'Mars', exact: true }).click()
  await page.getByRole('heading', { name: 'Mars' }).waitFor()
  await page.getByRole('button', { name: 'Land beside Perseverance' }).click()
  await page.getByRole('button', { name: 'Lift off' }).waitFor()
  await page.waitForTimeout(7500)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'All worlds' }).click()
  await page.getByText('Choose a world.').waitFor({ timeout: 20000 })
  await page.getByRole('button', { name: 'Leave the map' }).click()
  await page.getByRole('button', { name: 'Explore the map' }).waitFor()
})

test('the map works from the keyboard alone', async (t) => {
  const page = await openFilm(t)
  await page.keyboard.press('End')
  await page.getByRole('button', { name: 'Explore the map' }).focus()
  await page.keyboard.press('Enter')
  await page.locator('.world[data-world=Earth]:focus').waitFor()
  await page.locator('.world[data-world=Venus]').focus()
  await page.keyboard.press('Enter')
  await page.locator('.back:focus').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.world[data-world=Venus]:focus').waitFor()
})
