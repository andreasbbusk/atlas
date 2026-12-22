import assert from 'node:assert/strict'
import { test } from 'node:test'
import { floorAt } from '../../src/story/floor.ts'
import { dot } from '../../src/story/math.ts'
import { orbits } from '../../src/story/orbits.ts'
import {
  cameraAt,
  coverAt,
  effectAt,
  groundAt,
  length,
  pointed,
  shotAt,
  shots,
  startOf,
  starts,
} from '../../src/story/timeline.ts'
import { worlds } from '../../src/story/worlds.ts'

test('Earth stands clear of Saturn and its rings, and Saturn hides the Sun', () => {
  const { axis } = worlds.Saturn
  for (let t = pointed; t < pointed + 9; t += 0.5) {
    const { eye, among } = cameraAt(t)
    const towards = (at) => {
      const to = at.map((v, k) => v - among[k])
      return to.map((v) => v / Math.hypot(...to))
    }
    // How close to the planet's middle a line of sight passes, in its radii.
    const miss = (d) => Math.sqrt(dot(eye, eye) - dot(eye, d) ** 2)
    const [sun, earth] = [towards([0, 0, 0]), towards(orbits.Earth.at)]
    assert(miss(sun) < 0.97, `Sun at ${miss(sun)}`)
    assert(miss(earth) > 1.1, `Earth at ${miss(earth)}`)
    const far = -dot(eye, axis) / dot(earth, axis)
    assert(far < 0 || Math.hypot(...eye.map((v, k) => v + earth[k] * far)) > 2.4)
  }
})

test('the story ends on the frame it began with', () => {
  const [a, b] = [cameraAt(0), cameraAt(length - 1e-9)]
  for (const axis of ['eye', 'right', 'up', 'forward'])
    for (const k of [0, 1, 2]) assert(Math.abs(a[axis][k] - b[axis][k]) < 1e-6)
  const [first, last] = [shots[0], shots.at(-1)]
  assert(Math.abs(first.lon - (last.lon - last.spin * last.dur)) < 1e-9)
})

test('the world the story leaves or meets never drops out of the picture', () => {
  // Between two worlds the camera is far out, where both are points among the orbits.
  for (let t = 4; t < length - 14; t += 0.1) {
    if (coverAt(t)) continue
    const { eye, among, right, up, forward, fov } = cameraAt(t)
    // Diving in and climbing out fills the picture with it instead.
    if (Math.hypot(...eye) < 4) continue
    const i = shotAt(t)
    const shown = shots.slice(Math.max(0, i - 1), i + 2).some(({ name }) => {
      const to = orbits[name].at.map((v, k) => v - among[k])
      const [x, y] = [right, up].map((axis) => Math.abs(dot(to, axis)) / dot(to, forward) / Math.tan(fov / 2))
      return dot(to, forward) > 0 && x < 1.75 && y < 1
    })
    assert(shown, `gone at ${t.toFixed(1)}`)
  }
})

test('looking around keeps the subject in the middle', () => {
  for (const t of [8, starts[1] + 60, starts[2] + 60, starts[2] + 82, starts[3] + 15]) {
    const [plain, leaned] = [cameraAt(t), cameraAt(t, undefined, { yaw: 0.1, pitch: 0.04, beat: t })]
    const to = (c) => {
      // The spot in the middle of the plain picture, seen from both.
      const away = coverAt(t) ? undefined : Math.hypot(...plain.eye)
      if (!away) return 0
      const spot = plain.eye.map((v, k) => v + plain.forward[k] * away - c.eye[k])
      return Math.hypot(dot(spot, c.right), dot(spot, c.up)) / dot(spot, c.forward)
    }
    assert(to(leaned) < 1e-6, `${t}`)
    for (const [a, b] of [
      ['right', 'up'],
      ['up', 'forward'],
      ['forward', 'right'],
    ])
      assert(Math.abs(dot(leaned[a], leaned[b])) < 1e-9)
  }
})

test('each move of the camera is one smooth motion', () => {
  const step = 0.1
  for (let i = 0; i < shots.length; i++) {
    let last
    for (let t = starts[i] + step; t < starts[i] + shots[i].dur - step; t += step) {
      // Rough air on Venus is meant to shake.
      if (effectAt('shake', t, i)) {
        last = undefined
        continue
      }
      const [a, b] = [cameraAt(t, i), cameraAt(t + step, i)]
      const turn = [dot(b.forward, a.right), dot(b.forward, a.up), dot(b.right, a.up)].map((v) => (v / step) * 57.3)
      // Never faster than a glance, in degrees a second, and never a jolt.
      assert(Math.hypot(...turn) < 45, `${shots[i].id} spins at ${(t - starts[i]).toFixed(1)}`)
      if (last)
        assert(
          Math.hypot(...turn.map((v, k) => v - last[k])) / step < 25,
          `${shots[i].id} jolts at ${(t - starts[i]).toFixed(1)}`,
        )
      last = turn
    }
  }
})

test('the camera stays above every world and keeps a rigid frame', () => {
  for (let t = 0; t < length; t += 0.05) {
    const c = cameraAt(t)
    assert(c.height > 0, 'inside a planet at ' + t)
    // Only on the way to the ground does it come near one.
    if (!coverAt(t)) assert(c.height > 0.015, 'too low at ' + t)
    for (const [a, b] of [
      ['right', 'up'],
      ['up', 'forward'],
      ['forward', 'right'],
    ])
      assert(Math.abs(dot(c[a], c[b])) < 1e-9)
  }
})

test('the camera stays over the ground', () => {
  for (let t = 0; t < length; t += 0.05) {
    if (!coverAt(t)) continue
    const [x, y, z] = groundAt(t).eye
    // Venus rises to about 2 metres. By the rover it never comes closer than 40 centimetres.
    if (t < startOf('mars')) assert(y > 2.3, `${y} at ${t}`)
    else if (Math.hypot(x, z) < 0.6) assert(y - floorAt(x, z) > 0.004, `${y} at ${t}`)
  }
})

test('changing worlds does not move the camera', () => {
  for (const at of starts.slice(1)) {
    const [a, b] = [cameraAt(at - 1e-6), cameraAt(at)]
    for (const axis of ['right', 'up', 'forward', 'among'])
      for (const k of [0, 1, 2]) assert(Math.abs(a[axis][k] - b[axis][k]) < 1e-3, `${axis} at ${at}`)
    assert(Math.abs(a.fov - b.fov) < 1e-3)
    assert(Math.abs(a.shift - b.shift) < 1e-3)
  }
})
