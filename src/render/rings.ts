import { effect } from 'vgpu'
import { sunFrom } from '../story/orbits.ts'
import { onGround } from '../story/sites.ts'
import { BLIND, NONE } from './frame.ts'
import type { Ground, Kit } from './ground.ts'
import ringsShader from './shaders/rings/rings.wgsl'

// Among the ice of Saturn's rings. It needs no maps: every piece is made up on the spot.
export function createRings({ gpu, under }: Kit): Ground {
  const pass = effect(gpu, ringsShader, {
    set: { under, params: { camera: BLIND, sun: NONE, elapsed: 0, cover: 1 } },
  })
  const way = sunFrom('Saturn')
  const sun = onGround({ eye: way, right: way, up: way, forward: way }, 'rings').forward
  return {
    files: [],
    fetch() {},
    ready: () => true,
    at: () => [0, 0, 0],
    flash: () => 0,
    set: ({ elapsed }, camera, cover) => pass.set({ params: { camera, sun: [...sun, 0], elapsed, cover } }),
    warm: (f, scene) => f.pass(scene, pass),
    draw: (f, scene) => f.pass(scene, pass),
  }
}
