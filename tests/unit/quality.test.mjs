import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createQuality } from '../../src/render/quality.ts'

// Draws `frames` frames, each as slow as `cost` says for the share of pixels drawn.
function run(cost, frames = 2000) {
  const quality = createQuality()
  const full = quality.share.space
  let now = 1000
  for (let i = 0; i < frames; i++) quality.pace((now += cost(quality.share.space / full)), 'space')
  return quality.share.space / full
}

test('a fast machine keeps every pixel', () =>
  assert.equal(
    run(() => 16.7),
    1,
  ))
test('a slow machine trades pixels for motion, down to a limit', () => {
  const share = run((s) => 40 * s)
  assert(share < 0.9 && share > 0.5, `${share}`)
})
test('a slow display is not a slow machine', () =>
  assert.equal(
    run(() => 33.3, 120),
    1,
  ))
