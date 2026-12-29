import { effect } from 'vgpu'
import { AIM } from '../story/laser.ts'
import { type Vec, unit } from '../story/math.ts'
import { ROUTE } from '../story/rover.ts'
import { lakeAt, roverAt } from '../story/scene.ts'
import { effectAt } from '../story/timeline.ts'
import { MARS_SUN } from '../story/sites.ts'
import { BLIND, NONE } from './frame.ts'
import { type Ground, type Kit, once, pick } from './ground.ts'
import { type Machine, createMachine } from './machine.ts'
import { createRelief } from './relief.ts'
import { FIELD, type Stones, createStones, wideShadow } from './stones.ts'
import jezeroShader from './shaders/mars/jezero.wgsl'

const FILES = {
  sand: 'sand_ground.webp',
  tone: 'sand_tone.webp',
  paint: 'rover_paint.webp',
  rockPaint: 'rock_paint.webp',
  rockShape: 'rock_shape.webp',
  crater: 'jezero_height.webp',
  delta: 'delta_height.webp',
  craterPhoto: 'jezero_photo.webp',
  deltaPhoto: 'delta_photo.webp',
  nearby: 'mars_near.webp',
}
const SUN = unit(MARS_SUN)
const REACH = 0.05
const WHEEL = 0.263 // metres

// Jezero crater, with its lake, the rover and the stones around it.
export function createMars(kit: Kit): Ground {
  const { gpu, get, under, machine, shadow, tile, clamped, tiling } = kit
  const crater = createRelief(gpu, tile, 1024, 0.005, 0.4)
  const delta = createRelief(gpu, tile, 2048, 0.0025, 0.05)
  const wide = wideShadow(gpu)
  const pass = effect(gpu, jezeroShader, {
    set: {
      under,
      machine,
      shadow,
      clamped,
      crater: crater.to,
      delta: delta.to,
      tile,
      wrapped: tiling,
      crater_photo: tile,
      delta_photo: tile,
      sand: tile,
      tone: tile,
      nearby: tile,
      wide_shadow: wide,
      params: {
        camera: BLIND,
        elapsed: 0,
        cover: 1,
        water: 0,
        air: 0,
        rover: [0, 0, 0, 1],
        route: NONE,
        field: FIELD,
        act: 0,
      },
    },
  })
  let rover: Machine | undefined
  let stones: Stones | undefined
  return {
    files: Object.values(FILES),
    fetch: once(async () => {
      await Promise.all([
        createMachine(kit, 'rover').then((made) => (rover = made)),
        createStones(kit, delta.to, wide).then((made) => (stones = made)),
      ])
    }, kit.fail),
    ready: () => !!rover && !!stones && !!pick(FILES, get),
    at: (time): Vec => roverAt(time).at,
    flash: () => 0,
    set({ time, elapsed, glance = 0, aim = AIM, out }, camera, cover) {
      const maps = pick(FILES, get)!
      const { at, top, ahead, look, gone, arm, laser, dust } = roverAt(time, out)
      const place = [...at, REACH]
      crater.unpack(maps.crater)
      delta.unpack(maps.delta)
      rover!.set(
        {
          at,
          top,
          ahead,
          arm,
          size: 0.01,
          reach: REACH,
          rolled: gone / WHEEL,
          look: look + glance,
          sun: SUN,
          sunlight: [2.7, 2.45, 2.12],
          high: [0.78, 0.6, 0.45],
          low: [0.4, 0.22, 0.125],
        },
        camera,
        maps.paint,
      )
      stones!.set(camera, place, laser, aim, maps)
      pass.set({
        sand: maps.sand,
        tone: maps.tone,
        crater_photo: maps.craterPhoto,
        delta_photo: maps.deltaPhoto,
        nearby: maps.nearby,
        params: {
          camera,
          elapsed,
          cover,
          water: lakeAt(time),
          air: effectAt('lake', time),
          rover: place,
          route: [...ROUTE.to, ...ROUTE.way],
          field: FIELD,
          act: dust,
        },
      })
    },
    warm: (f, scene) => f.pass(scene, pass),
    draw(f, scene) {
      f.pass(shadow, (pass) => {
        rover!.cast(pass)
        stones!.cast(pass)
      })
      f.pass({ target: machine, clearDepth: 0 }, (pass) => {
        rover!.draw(pass)
        stones!.draw(pass)
      })
      f.pass(scene, pass)
    },
  }
}
