import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AIM, aimAt, onRock } from '../../src/story/laser.ts'
import { curve, dot } from '../../src/story/math.ts'
import { moon } from '../../src/story/moon.ts'
import { acts, cameraAt, groundAt, lines } from '../../src/story/timeline.ts'
import { orbits } from '../../src/story/orbits.ts'
import { waterAt } from '../../src/story/water.ts'
import { worlds } from '../../src/story/worlds.ts'

const lineWith = (words) => lines.find((l) => l.text.includes(words))

test('worlds lean as far as they really do', () => {
  const real = { Venus: 2.6, Earth: 23.4, Mars: 25.2, Saturn: 26.7, Neptune: 28.3 }
  for (const [name, tilt] of Object.entries(real)) {
    const lean = Math.acos(Math.abs(worlds[name].axis[1]) / Math.hypot(...worlds[name].axis)) * 57.3
    assert(Math.abs(lean - tilt) < 0.6, `${name} ${lean}`)
  }
})

test('the Moon is where it really is, and stands clear of the Earth and the words', () => {
  assert(Math.abs(Math.hypot(...moon.at) - 60.3) < 0.5)
  const { from, to } = lineWith('The Moon gets')
  for (let t = from; t <= to; t += 0.25) {
    const { eye, right, up, forward, fov, shift } = cameraAt(t)
    const off = moon.at.map((v, k) => v - eye[k])
    const depth = dot(off, forward) * Math.tan(fov / 2)
    const [x, y, size] = [dot(off, right) / depth, dot(off, up) / depth, moon.radius / depth]
    // On a 16:9 screen the words end at 40% of its width, and 60% of the way down.
    const half = Math.sqrt(Math.max(0, size ** 2 - (y + 0.2) ** 2))
    assert((x - half) / 1.78 + shift > -0.22, `over the words at ${t}`)
    assert(y + size < 0.1 && y + size > -0.7, `${y + size} at ${t}`)
  }
  // The camera flies past it, not through it.
  for (let t = 14; t < 30; t += 0.02)
    assert(Math.hypot(...moon.at.map((v, k) => v - cameraAt(t).eye[k])) > moon.radius * 1.5)
})

test('the pointer tells the truth: water by distance, and the laser on the rock', () => {
  const water = (name, age) => Math.round(waterAt(Math.hypot(...orbits[name].at), age))
  assert.deepEqual(
    ['Venus', 'Earth', 'Mars', 'Jupiter'].map((n) => water(n, 0)),
    [0, 1, 1, 2],
  )
  // In a billion years the zone has left us.
  assert.equal(water('Earth', 1), 0)
  const eye = groundAt(acts.find((a) => a.say === 'Fire the laser').at)
  const to = (at) => at.map((v, k) => v - eye.eye[k])
  aimAt(eye, to(onRock(AIM))).forEach((v, k) => assert(Math.abs(v - AIM[k]) < 1e-6))
  // Pointing anywhere else still hits it.
  for (const way of [
    [1, -0.2, 0],
    [-1, -0.2, 1],
    [0, 1, 0],
  ])
    assert(Math.hypot(...aimAt(eye, way)) < 0.25)
})

test('curves pass through their marks without overshooting', () => {
  const marks = [
    [0, 1],
    [1, 5],
    [2, 5],
    [5, 2],
  ]
  for (const [t, v] of marks) assert.equal(curve(marks, t), v)
  for (let t = 0; t <= 5; t += 0.01) {
    const v = curve(marks, t)
    assert(v >= 1 && v <= 5 + 1e-9)
  }
})
