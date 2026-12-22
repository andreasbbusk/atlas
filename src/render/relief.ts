import { type Gpu, type Target, effect, frame, target } from 'vgpu'
import type { Map2D } from './targets.ts'
import reliefShader from './shaders/mars/relief.wgsl'

// A height map packed in two bytes, turned into heights and slopes when it arrives. One unit is
// 100 metres: `step` units per count, `cell` units per texel.
export function createRelief(gpu: Gpu, tile: Target, size: number, step: number, cell: number) {
  const to = target(gpu, { size: [size, size], format: 'rgba16float' })
  const pass = effect(gpu, reliefShader, { set: { source: tile, params: { step, base: -5.403, cell } } })
  let done: Map2D | undefined
  return {
    to,
    unpack(source: Map2D) {
      if (done === source) return
      done = source
      pass.set({ source })
      frame(gpu, (f) => f.pass(to, pass))
    },
  }
}
