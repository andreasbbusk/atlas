import assert from 'node:assert/strict'
import { after, before } from 'node:test'
import { chromium } from 'playwright'
import { preview } from 'vite-plus'
import { length } from '../../src/story/timeline.ts'

let server, browser
before(async () => {
  server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  browser = await chromium.launch({ channel: 'chrome' })
})
after(async () => {
  await browser?.close()
  await server?.close()
})

// Any error or warning on the page fails the test.
export async function openPage(t, path = '', prepare) {
  const page = await browser.newPage()
  const errors = []
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) errors.push(m.text())
  })
  page.setDefaultTimeout(8000)
  await prepare?.(page)
  await page.goto(server.resolvedUrls.local[0] + path)
  return page
}
export async function openFilm(t, path) {
  const page = await openPage(t, path)
  await page.locator('.stage.ready').waitFor()
  return page
}
// The ring around the pause button shows how far the story has come.
export const now = (page) =>
  page.evaluate(
    (length) => (1 - parseFloat(document.querySelector('.still .run').style.strokeDashoffset)) * length,
    length,
  )
export const at = (page, t, on = true) => page.evaluate(([t, on]) => story(t, on), [t, on])
