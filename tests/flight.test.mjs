import assert from 'node:assert/strict'
import { test } from 'node:test'
import { end, flight, moonAt } from '../src/core/journey.ts'

test('planet discs, moons and rings stay clear throughout each flight', () => {
  // Bound Saturn by the outer edge of its rings even when the user has tilted it.
  for (let frame = 0; frame <= end * 1000; frame++) {
    const position = frame / 1000
    const projected = flight(position)
    const [x, y, radius] = moonAt(position)
    if (radius) projected.push({ x, y, radius })
    const extent = (b) => b.radius * (b.body === 6 ? 2.33 : 1)
    for (const [i, a] of projected.entries()) {
      for (const b of projected.slice(i + 1)) {
        if (!a.radius || !b.radius) continue
        const separation = Math.hypot((a.x - b.x) * 1.55, a.y - b.y)
        assert(
          separation > extent(a) + extent(b),
          'Overlap at scene ' + position,
        )
      }
    }
  }
})
