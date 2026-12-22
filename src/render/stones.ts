import { type FramePass, type Target, draw, frame, target } from 'vgpu'
import { AIM } from '../story/laser.ts'
import { BLIND, NONE, type Sight } from './frame.ts'
import type { Kit } from './ground.ts'
import { loadModels } from './model.ts'
import { scatter } from './scatter.ts'
import { type Map2D, SHADOW } from './targets.ts'
import rocksShader from './shaders/mars/rocks.wgsl'

// The stretch of valley the stones lie in. They throw their shadows into a map this wide, drawn once.
export const FIELD = [0.03, 0, 0, 0.9]

// The loose stones around the rover.
export async function createStones({ gpu, machine, shadow, tile, clamped }: Kit, delta: Target, wide: Target) {
  const models = await loadModels(gpu, 'rocks', scatter())
  if (gpu.disposed) return
  const set = {
    delta,
    clamped,
    params: { camera: BLIND, rover: [0, 0, 0, 1], field: FIELD, onto: FIELD, laser: NONE, aim: AIM },
  }
  const body = models.map(({ shape }) =>
    draw(gpu, {
      shader: rocksShader,
      geometry: shape,
      set: { ...set, shadow, paint_map: tile, shape_map: tile },
      entry: { vertex: 'vs_main', fragment: 'fs_main' },
      depth: { compare: 'greater' },
      targets: [machine],
    }),
  )
  const cast = models.map(({ shape }) =>
    draw(gpu, {
      shader: rocksShader,
      geometry: shape,
      set,
      entry: { vertex: 'vs_shadow', fragment: 'fs_shadow' },
      targets: [shadow],
    }),
  )
  const drawAll = (list: typeof cast) => (pass: FramePass) => {
    for (const each of list) pass.draw(each)
  }
  let laid = false
  return {
    set(camera: Sight, rover: number[], laser: number[], aim: number[], maps: { rockPaint: Map2D; rockShape: Map2D }) {
      const params = { camera, rover, field: FIELD, onto: rover, laser, aim }
      if (!laid) {
        for (const c of cast) c.set({ params: { ...params, onto: FIELD } })
        frame(gpu, (f) => f.pass(wide, drawAll(cast)))
        laid = true
      }
      for (const c of cast) c.set({ params })
      for (const b of body) b.set({ paint_map: maps.rockPaint, shape_map: maps.rockShape, params })
    },
    draw: drawAll(body),
    cast: drawAll(cast),
  }
}
export type Stones = NonNullable<Awaited<ReturnType<typeof createStones>>>
export const wideShadow = (gpu: Kit['gpu']) => target(gpu, SHADOW)
