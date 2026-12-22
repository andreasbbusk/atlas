import { chromium } from 'playwright'
import { preview } from 'vite-plus'

// Frame times at the heaviest moments of the film, on a large, sharp screen. Run it alone, with
// nothing else on the graphics card, before and after a change to a shader.
const moments = {
  Earth: 1,
  moon: 15.5,
  clouds: 64,
  'ground of Venus': 97,
  lake: 160,
  laser: 194.5,
  ice: 262,
  'past Saturn': 285.8,
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1512, height: 860 }, deviceScaleFactor: 2 })
await page.goto(server.resolvedUrls.local[0])
await page.locator('.stage.ready').waitFor()
for (const [name, at] of Object.entries(moments)) {
  await page.evaluate((at) => story(at, true), at)
  await page.waitForTimeout(1300)
  const gaps = await page.evaluate(async () => {
    const gaps = []
    let last = performance.now()
    for (const end = last + 3000; last < end;) {
      const now = await new Promise((frame) => requestAnimationFrame(() => frame(performance.now())))
      gaps.push(now - last)
      last = now
    }
    return gaps.sort((a, b) => a - b)
  })
  const share = (k) => gaps[Math.floor(gaps.length * k)].toFixed(1)
  console.log(`${name.padEnd(16)} ${share(0.5)} ms, slowest twentieth ${share(0.95)} ms`)
}
await browser.close()
await server.close()
