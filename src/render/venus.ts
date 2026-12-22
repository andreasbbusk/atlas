import { effect } from 'vgpu'
import { type Vec, unit } from '../story/math.ts'
import { probeAt } from '../story/scene.ts'
import { bake } from './bake.ts'
import { BLIND, NONE } from './frame.ts'
import { type Ground, type Kit, once, pick } from './ground.ts'
import { type Machine, type Stance, createMachine } from './machine.ts'
import venusShader from './shaders/venus/venus.wgsl'

const FILES = { slabs: 'venus_ground.webp', tone: 'rock_tone.webp', paint: 'rover_paint.webp' }
const REACH = 2.6

// From above the clouds of Venus down to the ground, with Venera 13.
export function createVenus(kit: Kit): Ground {
  const { gpu, get, under, machine, shadow, tile, clamped, tiling } = kit
  const pass = effect(gpu, venusShader, {
    set: {
      under,
      machine,
      shadow,
      clamped,
      tile,
      plains: bake(gpu, 1536, 1),
      wrapped: tiling,
      slabs: tile,
      tone: tile,
      params: { camera: BLIND, elapsed: 0, cover: 1, probe: [0, 0, 0, 1], flash: NONE, act: [0, 0] },
    },
  })
  let probe: Machine | undefined
  const stance = (time: number, elapsed: number): Stance => {
    const { at, loose, arm, rock } = probeAt(time)
    // It turns slowly on its way down, and swings a little under the parachute.
    const turn = 0.6 + at[1] * 0.02
    const hang = Math.min(1, Math.max(0, at[1]) / 20) * 0.07 * (loose ? 0.6 : 1)
    return {
      at,
      loose,
      arm: [arm, 0, 0],
      size: 1,
      reach: REACH,
      top: unit([Math.sin(elapsed * 0.7) * hang + rock, 1, Math.cos(elapsed * 0.9) * hang + rock * 0.6]),
      ahead: unit([Math.sin(turn), 0, Math.cos(turn)]),
      sun: [0, 1, 0],
      sunlight: [0.5, 0.33, 0.17],
      high: at[1] > 40 ? [0.95, 0.78, 0.52] : [0.8, 0.46, 0.17],
      low: [0.3, 0.17, 0.08],
    }
  }
  return {
    files: Object.values(FILES),
    fetch: once(async () => void (probe = await createMachine(kit, 'venera')), kit.fail),
    ready: () => !!probe && !!pick(FILES, get),
    at: (time): Vec => probeAt(time).at,
    flash: (time) => probeAt(time).flash[3]!,
    set({ time, elapsed }, camera, cover) {
      const { slabs, tone, paint } = pick(FILES, get)!
      const { at, flash, mist, dust } = probeAt(time)
      probe!.set(stance(time, elapsed), camera, paint)
      pass.set({
        slabs,
        tone,
        params: { camera, elapsed, cover, probe: [...at, REACH], flash, act: [mist, dust] },
      })
    },
    warm: (f, scene) => f.pass(scene, pass),
    draw(f, scene) {
      f.pass(shadow, probe!.cast)
      f.pass({ target: machine, clearDepth: 0 }, probe!.draw)
      f.pass(scene, pass)
    },
  }
}
