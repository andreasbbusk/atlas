import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { createReader } from '../../src/film/reader.ts'
import { floorAt } from '../../src/story/floor.ts'
import { cross, dot } from '../../src/story/math.ts'
import { roverAt } from '../../src/story/scene.ts'
import { acts } from '../../src/story/timeline.ts'

const { at } = acts.find((a) => a.reads)

// The tools at the end of the arm, from the model itself, turned as machine.wgsl turns them.
const bytes = gunzipSync(readFileSync(new URL('../../public/models/rover.bin.gz', import.meta.url)))
const unit = bytes.readFloatLE(8)
const tools = Array.from({ length: bytes.readUInt32LE(0) }, (_, i) =>
  [0, 2, 4, 6].map((k) => bytes.readInt16LE(12 + i * 24 + k)),
)
  .filter(([, , , part]) => part === 11)
  .map((v) => v.slice(0, 3).map((n) => (n / 32767) * unit))
const bend = ([up, on], a) => [up * Math.cos(a) + on * Math.sin(a), on * Math.cos(a) - up * Math.sin(a)]
const plus = ([a, b], [c, d]) => [a + c, b + d]
function toolsAt([shoulder, elbow, wrist]) {
  const joint = plus(plus([0.823, 1.342], bend([0, 0.819], shoulder)), bend([0.753, 0], elbow))
  return tools.map(([x, y, z]) => [x, ...plus(joint, bend([y - 1.576, z - 2.161], wrist))])
}

test('the arm comes down close over the rock and touches nothing on the way', () => {
  const rover = roverAt(at)
  const side = cross(rover.ahead, rover.top)
  const off = [0, floorAt(0, 0), 0].map((v, k) => (v - rover.at[k]) * 100)
  const rock = [side, rover.top, rover.ahead].map((axis) => dot(off, axis))
  const lowest = []
  for (let out = 0; out <= 1; out += 0.02) {
    const all = toolsAt(roverAt(at, out).arm)
    // The rock is a metre long and stands 11 centimetres out of the sand.
    const over = all.filter(([x, , z]) => Math.hypot(x - rock[0], z - rock[2]) < 0.5)
    const low = Math.min(...over.map(([, y]) => y)) - rock[1]
    assert(low > 0.13, `${low} over the rock at ${out}`)
    assert(Math.min(...all.map(([, y]) => y)) > 0.1, `in the sand at ${out}`)
    lowest.push(low)
  }
  assert(lowest.at(-1) < 0.18, `too far off: ${lowest.at(-1)}`)
  const middle = toolsAt(roverAt(at, 1).arm).reduce((sum, v) => sum.map((s, k) => s + v[k] / tools.length), [0, 0, 0])
  assert(Math.hypot(middle[0] - rock[0], middle[2] - rock[2]) < 0.15, 'beside the rock')
})

test('the arm goes out only while it is read about, and folds after', () => {
  const reader = createReader()
  const run = (seconds) => {
    for (let t = 0; t < seconds; t += 1 / 60) reader.step(1 / 60, true)
  }
  reader.start()
  run(5)
  assert.equal(reader.out(), 0)
  reader.look.value = 'arm'
  run(12)
  assert(reader.out() > 0.99)
  reader.close()
  run(14)
  assert.equal(reader.out(), 0)
  // The story's own arm does not listen.
  assert.deepEqual(roverAt(at - 8, 1).arm, roverAt(at - 8).arm)
})
