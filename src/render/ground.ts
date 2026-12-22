import type { Frame as Encoder, Gpu, Target } from 'vgpu'
import type { Vec } from '../story/math.ts'
import type { Frame, Sight } from './frame.ts'
import type { Map2D, Sampler } from './targets.ts'

// What the scenes on the ground share: where they draw, and how they read.
export type Kit = {
  gpu: Gpu
  fail: (error: unknown) => void
  get: (file: string) => Map2D | undefined
  // The view from space while a landing crosses over, and the machines on their own.
  under: Target
  machine: Target
  shadow: Target
  // Repeating noise, and what stands in for maps that are still on their way.
  tile: Target
  clamped: Sampler
  tiling: Sampler
}
// A place to land.
export type Ground = {
  files: string[]
  // Fetches its models, once.
  fetch(): void
  ready(): boolean
  // Where its machine stands at a second of the story, so earlier frames of it can be found again.
  at(time: number): Vec
  // Its lightning, which reaches everything alike.
  flash(time: number): number
  set(frame: Frame, sight: Sight, cover: number): void
  // Compiles its shader, so the first real frame does not wait for that.
  warm(f: Encoder, scene: Target): void
  draw(f: Encoder, scene: Target): void
}
export const once = (run: () => Promise<void>, fail: (error: unknown) => void) => {
  let asked = false
  return () => {
    if (asked) return
    asked = true
    run().catch(fail)
  }
}
// The maps a scene names, or nothing while one is on its way.
export function pick<K extends string>(files: Record<K, string>, get: Kit['get']) {
  const maps = Object.entries<string>(files).map(([name, file]) => [name, get(file)] as const)
  return maps.every(([, map]) => map) ? (Object.fromEntries(maps) as Record<K, Map2D>) : undefined
}
