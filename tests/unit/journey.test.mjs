import assert from 'node:assert/strict'
import { test } from 'node:test'
import { id } from '../../src/core/bodies.ts'
import {
  at,
  effectsAt,
  end,
  moonAt,
  passages,
  readingFade,
  shots,
  slug,
  still,
  storyAt,
} from '../../src/core/journey.ts'

test('chapter links keep their published fragments', () => {
  assert.deepEqual(shots.map((_, i) => slug(i)), [
    'start', 'prologue', 'sun', 'sun-story', 'mercury', 'mercury-story',
    'venus', 'venus-story', 'earth', 'earth-story', 'mars', 'mars-story',
    'jupiter', 'jupiter-story', 'saturn', 'saturn-story', 'uranus',
    'uranus-story', 'neptune', 'neptune-story', 'home',
  ])
  assert.throws(() => at('pluto'))
})

test('passages follow each shot with the passages that share its camera', () => {
  assert.equal(passages.length, 26)
  assert.equal(end, 25)
  const prologue = passages.filter((p) => p.chapter === at('prologue'))
  assert.deepEqual(prologue.map((p) => p.cooling), [0, 1, -1])
  for (const shot of ['venus', 'earth', 'mars']) {
    const reveals = passages.filter((p) => p.chapter === at(shot))
    assert.deepEqual(reveals.map((p) => p.reveal), [0, 1])
  }
})

test('the orbit change holds until the camera leaves Earth', () => {
  const last = passages.findLastIndex((p) => p.chapter === at('prologue'))
  assert.equal(storyAt(last + 0.5).cooling, -1)
  assert.equal(storyAt(last + 1).cooling, 0)
})

test('still views switch to the revealed state halfway', () => {
  const venus = id('Venus')
  assert.equal(still(at('venus'), venus, 0.49), 'Venus-clouds')
  assert.equal(still(at('venus'), venus, 0.5), 'Venus-radar')
  assert.equal(still(at('mercury-story'), id('Mercury'), 1), 'Mercury-pole')
  // A neighbour in the frame keeps its default view.
  assert.equal(still(at('venus'), id('Mercury'), 0), undefined)
  assert.equal(still(at('jupiter'), id('Jupiter'), 0), undefined)
})

test('the companion moon belongs to the nearest moon shot', () => {
  assert.equal(moonAt(at('jupiter-story')).body, id('Europa'))
  assert.equal(moonAt(at('jupiter-story') + 0.49).body, id('Europa'))
  // Enceladus already waits beside Saturn in the scene before its close pass.
  assert.equal(moonAt(at('saturn')).body, id('Enceladus'))
  assert(moonAt(at('saturn')).radius > 0)
})

test('reading column fades out before the camera pans', () => {
  const sun = passages.findIndex((p) => p.chapter === at('sun'))
  assert.deepEqual(readingFade(sun), { panel: 1, text: 1 })
  // Within a shot the column stays and only the paragraph crossfades.
  const sameShot = passages.findIndex((p) => p.chapter === at('venus')) + 0.4
  assert.equal(readingFade(sameShot).panel, 1)
  assert(readingFade(sameShot).text < 1)
  // A pan clears the column sooner than a plain cut.
  const venusLast = passages.findLastIndex((p) => p.chapter === at('venus'))
  const mercury = passages.findIndex((p) => p.chapter === at('mercury'))
  assert.equal(readingFade(venusLast + 0.25).panel, 0)
  assert(readingFade(mercury + 0.25).panel > 0)
})

// effectsAt and moonAt take the camera position, measured in shots.
test('story lighting is keyed to its shots', () => {
  assert.equal(effectsAt(at('earth')).night, 1)
  assert.equal(effectsAt(0).night, 0)
  assert.equal(effectsAt(0).flare, 0)
  assert.equal(effectsAt(0.7).flareFrom, 'limb')
  assert(effectsAt(0.7).flare > 0)
  assert.equal(effectsAt(at('venus')).veil, 1)
  assert.equal(effectsAt(at('venus-story') + 0.5).veil, 0)
})
