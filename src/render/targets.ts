import type { sampler } from 'vgpu'
import type { loadMap } from './maps.ts'

export type Sampler = ReturnType<typeof sampler>
export type Map2D = NonNullable<Awaited<ReturnType<typeof loadMap>>>
// Light without a ceiling. Sized to the screen before the first frame.
export const HDR = { size: [16, 16] as [number, number], format: 'rgba16float' as const }
// Depth from a light, for shadows.
export const SHADOW = {
  size: [2048, 2048] as [number, number],
  format: 'rgba16float' as const,
  depth: 'depth32float' as const,
  clearColor: [1, 0, 0, 1] as [number, number, number, number],
}
