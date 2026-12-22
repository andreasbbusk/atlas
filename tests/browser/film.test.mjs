import assert from 'node:assert/strict'
import { test } from 'node:test'
import { acts, lines } from '../../src/story/timeline.ts'
import { at, now, openFilm, openPage } from './open.mjs'

const near = async (page, t, within = 0.1) =>
  assert(Math.abs((await now(page)) - t) < within, `${await now(page)}, not ${t}`)
const act = (say) => acts.find((a) => a.say.includes(say))

test('nothing moves until the viewer presses, then it plays on by itself', async (t) => {
  const page = await openFilm(t)
  await page.waitForTimeout(1000)
  assert.equal(await now(page), 0)
  await page.getByRole('heading', { name: 'The Goldilocks Paradox' }).waitFor()
  // The map belongs to the ending.
  assert.equal(await page.getByRole('button', { name: /map/ }).count(), 0)
  await page.mouse.click(400, 300)
  await page.getByRole('button', { name: 'Begin' }).waitFor({ state: 'hidden' })
  await page.waitForTimeout(2500)
  assert((await now(page)) > 1.5)
  await page.getByText(lines[0].text).first().waitFor()
})

for (const [say, how] of [
  ['Cut the parachute', (page) => page.mouse.click(500, 300)],
  ['Take a picture', (page) => page.keyboard.press('Space')],
  ['Fire the laser', (page) => page.mouse.wheel(0, 100)],
])
  test(`the story waits, and one press is enough: ${say}`, async (t) => {
    const page = await openFilm(t)
    const { at: stop } = act(say)
    await at(page, stop - 0.8)
    const button = page.getByRole('button', { name: say })
    await button.waitFor()
    await page.waitForTimeout(1200)
    await near(page, stop, 0.3)
    await how(page)
    await button.waitFor({ state: 'hidden' })
    await page.waitForTimeout(1500)
    assert((await now(page)) > stop + 0.8)
  })

test('the picture taken on Venus becomes a print', async (t) => {
  const page = await openFilm(t)
  await at(page, act('Take a picture').at - 0.5)
  await page.getByRole('button', { name: 'Take a picture' }).click()
  await page.getByText('Venus, 1 March 1982').waitFor()
  const [red, , blue] = await page.locator('figure canvas').evaluate((print) => {
    const { data } = print.getContext('2d').getImageData(print.width / 2, 20, 1, 1)
    return [...data]
  })
  assert(red > 90 && red > blue * 1.5, `not the orange sky: ${red}, ${blue}`)
})

test('pausing holds the story, and arrows step through it', async (t) => {
  const page = await openFilm(t)
  await at(page, 66)
  await page.waitForTimeout(700)
  await page.getByRole('button', { name: 'Pause motion' }).click()
  const a = await now(page)
  assert(a > 66.1)
  await page.waitForTimeout(500)
  await near(page, a, 0.02)
  await page.getByRole('button', { name: 'Resume motion' }).click()
  await page.evaluate(() => document.activeElement.blur())
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(700)
  assert((await now(page)) > a + 5)
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(700)
  assert((await now(page)) < a)
})

test('one press anywhere finds Earth from Saturn', async (t) => {
  const page = await openFilm(t)
  await at(page, act('Find Earth').at - 0.3)
  await page.getByRole('button', { name: 'Find Earth' }).waitFor()
  await page.mouse.click(60, 60)
  // Out of the ice and round behind Saturn first.
  await page.locator('.mark').waitFor({ timeout: 18000 })
  await page.locator('.labels').getByText('Earth', { exact: true }).waitFor()
})

test('there is one way through, and it ends where it began', async (t) => {
  const page = await openFilm(t, '#saturn')
  await page.getByRole('heading', { name: 'Saturn' }).waitFor()
  assert(!page.url().includes('#'))
  assert.equal(await page.getByRole('slider').count(), 0)
  assert.equal(await page.getByRole('navigation').count(), 0)
  assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight))
  await page.keyboard.press('End')
  await page.getByText('For now, it is our turn.').waitFor()
  await page.getByRole('button', { name: 'Watch it again' }).click()
  await page.getByRole('heading', { name: 'The Goldilocks Paradox' }).waitFor()
  await page.waitForTimeout(3000)
  assert((await now(page)) > 1 && (await now(page)) < 10)
})

test('a browser that cannot draw the film gets a kind word', async (t) => {
  const page = await openPage(t, '', (page) => page.addInitScript(() => delete Navigator.prototype.gpu))
  await page.getByRole('heading', { name: 'Atlas needs a stronger device' }).waitFor()
  assert.equal(await page.locator('canvas').count(), 0)
})
