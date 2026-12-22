import assert from 'node:assert/strict'
import { test } from 'node:test'
import { extent as reach } from '../../src/core/bodies.ts'
import {
  end,
  flight,
  moonAt,
  storyAt,
  viewScale,
} from '../../src/core/journey.ts'

test('planet discs, moons and rings stay clear throughout each flight', () => {
  // Bound Saturn by the outer edge of its rings even when the user has tilted it.
  for (const aspect of [0.49, 0.8, 1.55, 2]) {
    for (let frame = 0; frame <= end * 1000; frame++) {
      const { camera: position, cooling } = storyAt(frame / 1000)
      const projected = flight(position, cooling, aspect)
      const moon = moonAt(position, aspect)
      if (moon.radius) projected.push(moon)
      const scale = viewScale(position, aspect)
      const extent = (b) => b.radius * scale * reach(b.body)
      for (const [i, a] of projected.entries()) {
        for (const b of projected.slice(i + 1)) {
          if (!a.radius || !b.radius) continue
          const separation = Math.hypot((a.x - b.x) * aspect, a.y - b.y)
          assert(
            separation > extent(a) + extent(b),
            'Overlap at scene ' + position + ' aspect ' + aspect,
          )
        }
      }
    }
  }
})
