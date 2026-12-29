import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pieces, versions } from '../../src/film/article.ts'
import { createReader, looks } from '../../src/film/reader.ts'
import { floorAt } from '../../src/story/floor.ts'
import { dot, cross } from '../../src/story/math.ts'
import { roverAt } from '../../src/story/scene.ts'
import { onGround } from '../../src/story/sites.ts'
import { acts, cameraAt } from '../../src/story/timeline.ts'

const { at } = acts.find((a) => a.reads)
const still = { yaw: 0, pitch: 0, beat: 0 }

test('every marked word leads somewhere, and the short version is the short one', () => {
  for (const paragraph of Object.values(versions).flat()) {
    const all = pieces(paragraph)
    assert(!/[[\]]/.test(all.map((p) => p.text).join('')), paragraph)
    for (const { look, link } of all) assert(link || !look || look in looks, look)
  }
  const size = (v) => v.join(' ').split(' ').length
  assert(size(versions.Default) < 110 && size(versions.Long) > size(versions.Default) * 4)
})

test('the camera goes to each part, never through the rover or the ground, and back into the story', () => {
  const reader = createReader()
  const rover = roverAt(at)
  const side = cross(rover.ahead, rover.top)
  const fly = (seconds) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      reader.step(1 / 60, true)
      const camera = reader.camera(at, still, 1.6)
      if (!camera) return
      const { eye } = onGround(camera, 'mars')
      assert(eye[1] - floorAt(eye[0], eye[2]) > 0.002, 'in the ground')
      const off = eye.map((v, k) => (v - rover.at[k]) * 100)
      const [x, y, z] = [dot(off, side), dot(off, rover.top), dot(off, rover.ahead)]
      assert(Math.abs(x) > 1.4 || y > 2.3 || Math.abs(z) > 1.7, `inside the rover, on the way to ${reader.look.value}`)
    }
  }
  reader.start()
  fly(4)
  for (const from of Object.keys(looks))
    for (const to of Object.keys(looks)) {
      reader.look.value = from
      fly(4)
      reader.look.value = to
      fly(4)
    }
  reader.close()
  reader.step(1 / 60, true)
  const last = () => reader.camera(at, still, 1.6)
  let before = last()
  while (reader.reading.value) {
    before = last() ?? before
    reader.step(1 / 60, true)
  }
  assert.equal(last(), undefined)
  // The last step lands where the story stands.
  const apart = Math.hypot(...before.eye.map((v, k) => v - cameraAt(at).eye[k])) * 33895 * 100
  assert(apart < 0.05, `${apart} metres off`)
})

test('the article closes when the story moves on without it', () => {
  const reader = createReader()
  reader.start()
  reader.step(1, true)
  reader.step(1 / 60, false)
  assert(!reader.open.value && !reader.reading.value && !reader.camera(at, still, 1.6))
})
