import assert from 'node:assert/strict'
import { test } from 'node:test'
import { probeAt, roverAt } from '../../src/story/scene.ts'
import { acts, length, lines, shots, starts, stops } from '../../src/story/timeline.ts'

const lineWith = (words) => lines.find((l) => l.text.includes(words))
const middle = (words) => (lineWith(words).from + lineWith(words).to) / 2

test('what is on screen matches the words', () => {
  assert(Math.abs(probeAt(middle('Fifty-five')).at[1] - 55) < 1.5)
  assert.equal(probeAt(lineWith('Fifty-five').to).loose, 0)
  assert(probeAt(middle('parachute')).loose > 0)
  assert(probeAt(middle('On the ground')).at[1] < 0.5)
  const [rover, later] = [roverAt(lineWith('size of a car').from), roverAt(lineWith('size of a car').to)]
  assert(later.gone > rover.gone)
  // It has stopped, a few metres from the rock at the origin.
  const { at } = roverAt(lineWith('found this rock').from)
  assert.deepEqual(at, roverAt(lineWith('found this rock').to).at)
  assert(Math.hypot(at[0], at[2]) * 100 < 4)
})

test('acts come in order', () => {
  let previous = 0
  for (const { at, say } of acts) {
    assert(at >= previous && at < length, say)
    previous = at
  }
  assert.deepEqual(
    stops,
    stops.toSorted((a, b) => a - b),
  )
})

test('the viewer is never left watching for long', () => {
  const at = [...acts.map((a) => a.at), length]
  for (let i = 1; i < at.length; i++) assert(at[i] - at[i - 1] < 43, `${at[i - 1]} to ${at[i]}`)
})

test('lines fit inside their shots and leave time to read', () => {
  for (const s of shots) {
    let previous = 0
    for (const [from, to, text] of s.lines) {
      assert(from >= previous && to > from && to <= s.dur, s.id + ': ' + text)
      // Nobody reads faster than about 21 characters a second.
      assert(text.length / (to - from) < 21.5, 'too fast: ' + text)
      previous = to
    }
  }
  assert.equal(starts.at(-1) + shots.at(-1).dur, length)
})
