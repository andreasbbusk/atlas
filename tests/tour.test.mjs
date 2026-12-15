import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright'
import { preview } from 'vite-plus'

let server, browser
before(async () => {
  server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  browser = await chromium.launch({ channel: 'chrome' })
})
after(async () => {
  await browser?.close()
  await server?.close()
})

async function openTour(t, fallback = false) {
  const page = await browser.newPage()
  const errors = []
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) errors.push(m.text())
  })
  page.setDefaultTimeout(5000)
  if (fallback) {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'gpu', { value: undefined }),
    )
  }
  await page.goto(server.resolvedUrls.local[0])
  return page
}

test('stars drift until playback is paused', async (t) => {
  const page = await openTour(t)
  const sky = page.locator('.sky')
  const drift = () => sky.evaluate((el) => getComputedStyle(el).translate)
  const initial = await drift()
  await page.waitForFunction(
    (start) =>
      getComputedStyle(document.querySelector('.sky')).translate !== start,
    initial,
  )
  await page.getByRole('button', { name: 'Pause rotation' }).click()
  await sky.evaluate(async (el) => {
    await el.getAnimations()[0].ready
  })
  const paused = await drift()
  await page.waitForTimeout(200)
  assert.equal(await drift(), paused)
})

test('wheel bursts stop at one scene and small gestures settle back', async (t) => {
  const page = await openTour(t)
  await page.getByRole('button', { name: 'Pause rotation' }).click()
  await page.mouse.move(900, 380)
  const settled = async (chapter) => {
    await page.waitForFunction(
      (y) =>
        window.scrollY === y &&
        getComputedStyle(document.querySelector('article')).opacity === '1',
      chapter * 1150,
    )
  }
  await page.mouse.wheel(0, 100)
  await page.waitForFunction(() => window.scrollY > 20)
  await settled(0)
  // A continuous wheel burst must not queue chapters after arrival.
  for (let i = 0; i < 17; i++) {
    await page.mouse.wheel(0, 4800)
    await page.waitForTimeout(80)
  }
  await page.waitForTimeout(300)
  await settled(1)
  await page.mouse.wheel(0, -18000)
  await settled(0)
  // Stop within the former half-faded range, in both directions.
  await page.mouse.wheel(0, 420)
  await settled(1)
  await page.waitForURL('**/#prologue')
  await page.mouse.wheel(0, -420)
  await settled(0)
  await page.mouse.wheel(0, 420)
  await page.waitForFunction(() => window.scrollY > 350)
  await page.keyboard.press('End')
  await settled(20)
})

test('WebGPU renders the linked planet and supports focus mode', async (t) => {
  const page = await openTour(t)
  const canvas = page.locator('canvas')
  await page.getByRole('button', { name: 'Pause rotation' }).click()
  const earth = await canvas.screenshot()
  await page.goto(server.resolvedUrls.local[0] + '#saturn')
  await page.waitForFunction(() => window.scrollY === 14 * 1150)
  await page.waitForFunction(
    () => document.querySelector('.planet').ariaLabel === 'Saturn',
  )
  assert(!earth.equals(await canvas.screenshot()))
  await canvas.dblclick()
  await page.getByText('Back to story').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('article').waitFor()
})

test('restart and keyboard navigation reach all 21 chapter URLs', async (t) => {
  const page = await openTour(t)
  await page.keyboard.press('End')
  await page.waitForURL('**/#home')
  await page.getByText('Return to the beginning', { exact: false }).click()
  await page.waitForURL('**/#start')
  const chapters = new Set()
  for (let i = 0; i < 21; i++) {
    if (i) {
      const current = page.url()
      await page.keyboard.press('ArrowDown')
      await page.waitForURL((url) => url.href !== current)
    }
    chapters.add(page.url())
  }
  assert.equal(chapters.size, 21)
})

test('reduced motion and still images work without WebGPU', async (t) => {
  const page = await openTour(t, true)
  assert.equal(
    await page.locator('.sky').evaluate((el) => getComputedStyle(el).translate),
    'none',
  )
  await page.keyboard.press('End')
  await page.keyboard.press('ArrowLeft')
  await page.waitForSelector('.planet img[src$="Neptune.webp"]')
  await page
    .locator('.planet img[src$="Neptune.webp"]')
    .evaluate((img) => img.decode())
})
