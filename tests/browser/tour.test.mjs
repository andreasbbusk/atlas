import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright'
import { preview } from 'vite-plus'
import { QUEUE, STEP, at, end, passages, shots } from '../../src/core/journey.ts'

// Scroll step of a shot's first passage, plus any later passages sharing its camera.
const step = (shot, extra = 0) =>
  passages.findIndex((p) => p.chapter === at(shot)) + extra

let server, browser
before(async () => {
  server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  browser = await chromium.launch({ channel: 'chrome' })
})
after(async () => {
  await browser?.close()
  await server?.close()
})

async function openTour(t, fallback = false, options = {}) {
  const page = await browser.newPage(options)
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

test('scrolling over Earth keeps small movements and limits queued travel', async (t) => {
  const page = await openTour(t)
  await page.getByRole('button', { name: 'Pause rotation' }).click()
  const cursor = () =>
    page.locator('canvas').evaluate((el) => getComputedStyle(el).cursor)
  await page.mouse.move(50, 50)
  assert.equal(await cursor(), 'auto')
  await page.mouse.move(640, 600)
  assert.equal(await cursor(), 'none')
  await page.getByText('Explore', { exact: true }).waitFor()
  const settled = async (y) =>
    page.waitForFunction((target) => scrollY === target, y)
  await page.mouse.wheel(0, 100)
  await settled(100)
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate(() => scrollY), 100)
  // A huge wheel burst queues at most QUEUE of a step ahead.
  const queued = Math.round(100 + STEP * QUEUE)
  await page.mouse.wheel(0, 18000)
  await settled(queued)
  await page.mouse.wheel(0, 18000)
  await page.waitForFunction((y) => scrollY > y, queued + 20)
  await page.mouse.wheel(0, -18000)
  await page.waitForFunction((y) => scrollY < y, queued)
  await page.keyboard.press('End')
  await settled(end * STEP)
})

test('WebGPU renders the linked planet and supports focus mode', async (t) => {
  const page = await openTour(t)
  const canvas = page.locator('canvas')
  await page.getByRole('button', { name: 'Pause rotation' }).click()
  await page.mouse.move(640, 50)
  await page
    .locator('article, .playback')
    .evaluateAll((els) =>
      Promise.all(
        els.flatMap((el) => el.getAnimations().map((a) => a.finished)),
      ),
    )
  const earth = await canvas.screenshot()
  const drag = async (y) => {
    await page.mouse.move(640, y)
    await page.mouse.down()
    await page.mouse.move(760, y, { steps: 4 })
    await page.mouse.up()
    return canvas.screenshot()
  }
  assert(earth.equals(await drag(50)))
  assert(!earth.equals(await drag(600)))
  assert(await page.locator('article').isVisible())
  await page.getByText('Explore', { exact: true }).waitFor()
  await page.goto(server.resolvedUrls.local[0] + '#saturn')
  await page.waitForFunction((y) => window.scrollY === y, step('saturn') * STEP)
  await page.waitForFunction(
    () => document.querySelector('.planet').ariaLabel === 'Saturn',
  )
  assert(!earth.equals(await canvas.screenshot()))
  await canvas.dblclick()
  await page.getByText('Back to story').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('article').waitFor()
})

test('restart and keyboard navigation keep one URL across every scene', async (t) => {
  const page = await openTour(t)
  const url = server.resolvedUrls.local[0]
  await page.keyboard.press('End')
  await page.getByText('Return to the beginning', { exact: false }).click()
  await page.getByRole('heading', { name: 'The Goldilocks Paradox' }).waitFor()
  const chapters = new Set()
  for (let i = 0; i < passages.length; i++) {
    if (i) await page.keyboard.press('ArrowDown')
    await page.waitForFunction((y) => scrollY === y, i * STEP)
    chapters.add(await page.locator('h1').innerText())
    assert.equal(page.url(), url)
  }
  assert.equal(chapters.size, shots.length)
})

test('scrolling drives both Earth sequences in either direction without dragging', async (t) => {
  const page = await openTour(t)
  const url = server.resolvedUrls.local[0]
  await page.goto(url + '#prologue')
  await page.getByRole('button', { name: 'Pause rotation' }).click()
  const goTo = async (position) => {
    await page.evaluate((y) => scrollTo(0, y), position * STEP)
    await page.waitForFunction((y) => scrollY === y, position * STEP)
  }
  await page.mouse.move(260, 400)
  await page.mouse.down()
  await page.mouse.move(510, 400, { steps: 5 })
  await page.mouse.up()
  await page.getByText(/100% of today/).waitFor()
  await goTo(step('prologue', 1))
  await page.getByText(/69% of today/).waitFor()
  await goTo(step('prologue', 2))
  await page.getByText(/156% of today/).waitFor()
  await goTo(step('prologue', 2.5))
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector('article')).opacity === '0',
  )
  await goTo(step('sun'))
  await page.getByRole('heading', { name: 'The Sun' }).waitFor()
  await goTo(step('prologue', 1))
  await page.getByText(/69% of today/).waitFor()
  await goTo(step('earth'))
  const night = page.getByRole('paragraph').filter({ hasText: 'Long after' })
  await night.waitFor()
  await page.mouse.click(1000, 400)
  const dial = page.getByRole('slider', { name: 'Sunlight' })
  await dial.waitFor()
  await page.waitForTimeout(750)
  const day = await page.locator('canvas').screenshot()
  await dial.press('End')
  await page.getByText('0% illuminated', { exact: true }).waitFor()
  assert(!day.equals(await page.locator('canvas').screenshot()))
  await page.keyboard.press('Escape')
  assert(await night.isVisible())
  await goTo(step('earth', 1))
  await page.getByRole('paragraph').filter({ hasText: 'In infrared' }).waitFor()
  await goTo(step('earth'))
  await night.waitFor()
  assert.equal(page.url(), url)
})

test('Venus and Mars reveal a second surface and reverse with scroll', async (t) => {
  const page = await openTour(t)
  await page.getByRole('button', { name: 'Pause rotation' }).click()
  const globe = () =>
    page.screenshot({ clip: { x: 120, y: 190, width: 370, height: 270 } })
  for (const [hash, copy] of [
    ['venus', 'Radar passes'],
    ['mars', 'Fill the northern'],
  ]) {
    await page.goto(server.resolvedUrls.local[0] + '#' + hash)
    await page.waitForFunction(
      (name) =>
        document.querySelector('.planet').ariaLabel.toLowerCase() === name,
      hash,
    )
    const first = await globe()
    await page.mouse.move(260, 400)
    await page.mouse.down()
    await page.mouse.move(760, 420, { steps: 4 })
    await page.mouse.up()
    assert(!first.equals(await globe()))
    await page.keyboard.press('ArrowDown')
    await page.getByRole('paragraph').filter({ hasText: copy }).waitFor()
    assert(!first.equals(await globe()))
    await page.keyboard.press('ArrowUp')
    await page
      .getByRole('paragraph')
      .filter({ hasText: copy })
      .waitFor({ state: 'hidden' })
    assert(first.equals(await globe()))
  }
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

test('moon passages keep their subject in focus mode', async (t) => {
  const page = await openTour(t)
  for (const [hash, name] of [
    ['jupiter-story', 'Europa'],
    ['saturn-story', 'Enceladus'],
  ]) {
    await page.goto(server.resolvedUrls.local[0] + '#' + hash)
    await page.getByRole('img', { name }).waitFor()
    await page.keyboard.press('f')
    await page.getByRole('heading', { name, level: 2 }).waitFor()
    await page.keyboard.press('Escape')
  }
})

test('still views show the night hemisphere, northern ocean and moons', async (t) => {
  const page = await openTour(t, true)
  for (const [position, name] of [
    [step('earth'), 'Earth-night'],
    [step('earth', 1), 'Earth-heat'],
    [step('mars'), 'Mars'],
    [step('mars', 1), 'Mars-ocean'],
    [step('mars-story'), 'Mars-pole'],
    [step('jupiter-story'), 'Europa'],
    [step('saturn-story'), 'Enceladus'],
  ]) {
    await page.evaluate((y) => window.scrollTo(0, y), position * STEP)
    await page
      .locator('.planet img[src="/views/' + name + '.webp"]')
      .evaluate((img) => img.decode())
  }
})

test('tap a companion moon, zoom the still and return to its parent', async (t) => {
  const page = await openTour(t, true, {
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  })
  await page.goto(server.resolvedUrls.local[0] + '#jupiter')
  const moon = page.locator('img[src$="Europa.webp"]')
  await moon.evaluate((img) => img.decode())
  const y = await page.evaluate(() => scrollY)
  const box = await moon.boundingBox()
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
  await page.getByRole('heading', { name: 'Europa' }).waitFor()
  await page.getByRole('slider', { name: 'Zoom' }).fill('2')
  await page.getByText('2.0×').waitFor()
  await page.getByRole('button', { name: 'Back to story' }).tap()
  await page.getByRole('heading', { name: 'Jupiter' }).waitFor()
  assert.equal(await page.evaluate(() => scrollY), y)
})

test('guided views change the live layer and reset the camera', async (t) => {
  const page = await openTour(t, false, { reducedMotion: 'reduce' })
  await page.goto(server.resolvedUrls.local[0] + '#venus')
  await page.locator('.playback').waitFor()
  await page.keyboard.press('f')
  const globe = () =>
    page.screenshot({ clip: { x: 270, y: 200, width: 320, height: 320 } })
  const clouds = await globe()
  await page.getByRole('button', { name: /Radar/ }).click()
  assert(!clouds.equals(await globe()))
  const zoom = page.getByRole('slider', { name: 'Zoom' })
  await zoom.fill('2')
  await page.getByRole('button', { name: /Cloud deck/ }).click()
  assert.equal(await zoom.inputValue(), '1')
  assert(clouds.equals(await globe()))
})

test('all guided stills load on a phone without WebGPU', async (t) => {
  const page = await openTour(t, true, {
    viewport: { width: 390, height: 844 },
  })
  for (const hash of [
    'sun',
    'mercury',
    'venus',
    'earth',
    'mars',
    'jupiter',
    'saturn',
    'uranus',
    'neptune',
    'jupiter-story',
    'saturn-story',
  ]) {
    await page.goto(server.resolvedUrls.local[0] + '#' + hash)
    await page.waitForFunction((y) => scrollY === y, step(hash) * STEP)
    await page.keyboard.press('f')
    const name = await page.locator('h2').innerText()
    for (let i = 0; i < 3; i++) {
      await page.locator('.choices button').nth(i).click()
      await page
        .locator(`img[src="/views/inspect/${name}-${i}.webp"]`)
        .evaluate((img) => img.decode())
    }
    await page.keyboard.press('Escape')
  }
})

test('story close-ups follow the reveal and return to the same passage', async (t) => {
  const page = await openTour(t, true)
  for (const [hash, before, after] of [
    ['venus', 'Cloud deck', 'Radar'],
    ['earth', 'Night lights', 'Infrared'],
    ['mars', 'Lowlands', 'Ocean'],
  ]) {
    await page.goto(server.resolvedUrls.local[0] + '#' + hash)
    for (const title of [before, after]) {
      if (title === after) await page.keyboard.press('ArrowDown')
      const invitation = page.locator('.close-up')
      const label = await invitation.innerText()
      const y = await page.evaluate(() => scrollY)
      await invitation.click()
      assert.match(
        await page.locator('[aria-pressed=true]').innerText(),
        new RegExp(title),
      )
      await page.getByRole('button', { name: 'Back to story' }).click()
      assert.equal(await invitation.innerText(), label)
      assert.equal(await page.evaluate(() => scrollY), y)
    }
  }
})

test('leaving totality keeps the Moon over the Sun just before the chapter boundary', async (t) => {
  const page = await openTour(t)
  await page.clock.install()
  await page.reload()
  await page.getByRole('button', { name: 'Pause rotation' }).click()
  // The Sun fills the frame while Earth is still the outgoing texture.
  const y = Math.round((step('sun') - 0.09) * STEP)
  await page.evaluate((offset) => scrollTo(0, offset), y)
  await page.getByRole('button', { name: 'See totality' }).click()
  await page.clock.pauseAt(new Date(Date.now() + 2000))
  await page.clock.runFor(64)
  const centre = () =>
    page.screenshot({ clip: { x: 830, y: 345, width: 30, height: 30 } })
  const totality = await centre()
  await page.keyboard.press('Escape')
  await page.clock.runFor(112)
  assert(totality.equals(await centre()))
  await page.clock.fastForward(1100)
  await page.clock.runFor(64)
  assert(!totality.equals(await centre()))
  assert.equal(await page.evaluate(() => scrollY), y)
})
