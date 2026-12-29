import assert from 'node:assert/strict'
import { test } from 'node:test'
import { acts } from '../../src/story/timeline.ts'
import { at, now, openFilm } from './open.mjs'

const stop = acts.find((a) => a.reads).at

test('on Mars there is something to read, and the story waits for it', async (t) => {
  const page = await openFilm(t)
  await at(page, stop - 0.8)
  const offer = page.getByRole('button', { name: 'Read about the rover' })
  await offer.focus()
  await page.keyboard.press('Enter')
  const article = page.getByRole('article', { name: 'The rover and the rock' })
  await article.waitFor()
  await page.getByRole('button', { name: 'Go to Saturn' }).waitFor({ state: 'hidden' })
  // Nothing done to the article, or beside it, moves the story on.
  await page.getByRole('button', { name: 'Long' }).click()
  await article.getByRole('heading', { name: 'Still there' }).waitFor()
  const arm = article.getByRole('button', { name: 'The arm' })
  await arm.click()
  assert.equal(await arm.getAttribute('aria-pressed'), 'true')
  await article.hover()
  await page.mouse.wheel(0, 300)
  await page.mouse.move(1200, 300)
  await page.mouse.wheel(0, 300)
  await page.mouse.click(1200, 300)
  await page.keyboard.press('Space')
  await page.waitForTimeout(500)
  assert(await article.isVisible())
  await page.keyboard.press('Escape')
  await article.waitFor({ state: 'hidden' })
  await page.locator('.offer:focus').waitFor()
  assert(Math.abs((await now(page)) - stop) < 0.1)
  await page.getByRole('button', { name: 'Go to Saturn' }).click()
  await page.waitForTimeout(1500)
  assert((await now(page)) > stop + 0.5)
})
