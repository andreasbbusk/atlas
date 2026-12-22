import { type Gpu, effect, frame, target } from 'vgpu'
import bakeShader from './shaders/bake.wgsl'

// Terrain and cloud shapes: computed once at the start, looked up ever after. Kind 0 is repeating
// noise, kind 1 the plains of Venus.
export function bake(gpu: Gpu, size: number, kind: 0 | 1) {
  const to = target(gpu, { size: [size, size], format: 'rgba16float' })
  const pass = effect(gpu, bakeShader, { set: { params: { kind } } })
  frame(gpu, (f) => f.pass(to, pass))
  return to
}
