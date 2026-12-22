import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createMap } from '../../src/map/map.ts'
import { coverOf } from '../../src/story/sites.ts'
import { length, poseAt } from '../../src/story/timeline.ts'
import { worlds } from '../../src/story/worlds.ts'

test('the map flies to every world and lands without touching the ground', () => {
  const map = createMap()
  const fly = (check) => {
    let guard = 0
    do {
      map.step(1 / 30)
      const { camera, world } = map.frame()
      assert(camera.height > 0 && camera.eye.every(Number.isFinite))
      check?.(camera, world)
    } while (map.moving.value && ++guard < 1200)
    assert(!map.moving.value)
  }
  map.enter(poseAt(length - 1e-3))
  fly()
  for (const name of Object.keys(worlds)) {
    map.go('world', name)
    fly()
    assert.equal(map.name.value, name)
    if (['Venus', 'Mars'].includes(name)) {
      map.turn(700, -300)
      map.go('ground')
      fly()
      assert.equal(coverOf(map.frame().camera, worlds[name].ground), 1)
      map.go('world')
      fly()
    }
    map.go('map')
    fly()
  }
})
