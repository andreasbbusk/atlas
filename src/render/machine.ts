import { type FramePass, draw } from 'vgpu'
import { type Vec, cross, mix, unit } from '../story/math.ts'
import { BLIND, NONE, type Sight } from './frame.ts'
import type { Kit } from './ground.ts'
import { loadModel } from './model.ts'
import type { Map2D } from './targets.ts'
import machineShader from './shaders/machine.wgsl'

export type Stance = {
  at: Vec
  top: Vec
  ahead: Vec
  // Of one metre, in the scene's units.
  size: number
  // How far the shadow map reaches.
  reach: number
  sun: Vec
  sunlight: Vec
  high: Vec
  low: Vec
  // The rover's own: wheels, head and arm. And the parachute's.
  rolled?: number
  look?: number
  arm?: Vec
  // For Venera the first of the arm's angles is how far its own arm has dropped.
  loose?: number
}

// The rover or the probe: a model with its paint, and the shadow it throws.
export async function createMachine({ gpu, machine, shadow, tile, clamped }: Kit, name: 'rover' | 'venera') {
  const model = await loadModel(gpu, name)
  if (gpu.disposed) return
  const params = {
    camera: BLIND,
    at: NONE,
    left: NONE,
    top: NONE,
    ahead: NONE,
    sun: NONE,
    sunlight: NONE,
    high: NONE,
    low: NONE,
    loose: 0,
    venus: name === 'venera' ? 1 : 0,
    arm: NONE,
  }
  const body = draw(gpu, {
    shader: machineShader,
    geometry: model.shape,
    set: { params, shadow, paint_map: tile, smooth_sampler: clamped },
    entry: { vertex: 'vs_main', fragment: 'fs_main' },
    depth: { compare: 'greater' },
    targets: [machine],
  })
  const cast = draw(gpu, {
    shader: machineShader,
    geometry: model.shape,
    set: { params },
    entry: { vertex: 'vs_shadow', fragment: 'fs_shadow' },
    targets: [shadow],
  })
  return {
    set(stance: Stance, camera: Sight, paint: Map2D) {
      const {
        at,
        top,
        ahead,
        size,
        reach,
        sun,
        sunlight,
        high,
        low,
        rolled = 0,
        look = 0,
        arm = [0, 0, 0],
        loose = 0,
      } = stance
      const right = unit(cross(top, ahead))
      const params = {
        camera,
        at: [...at, size],
        // A model's left is the scene's right, turned around: their axes are mirrored.
        left: [...mix(right, right, -1, 0), rolled],
        top: [...cross(ahead, right), 0],
        ahead: [...ahead, 0],
        sun: [...sun, reach],
        sunlight: [...sunlight, model.scale],
        high: [...high, look],
        low: [...low, 0],
        loose,
        arm: [...arm, 0],
      }
      body.set({ params, paint_map: paint })
      cast.set({ params })
    },
    draw: (pass: FramePass) => pass.draw(body),
    cast: (pass: FramePass) => pass.draw(cast),
  }
}
export type Machine = NonNullable<Awaited<ReturnType<typeof createMachine>>>
