import { type Gpu, type Target, effect, target } from 'vgpu'
import { type Camera, lensAt, shiftAt } from '../story/camera.ts'
import { type Vec, mix } from '../story/math.ts'
import { orbits } from '../story/orbits.ts'
import { coverOf, onGround } from '../story/sites.ts'
import type { World } from '../story/worlds.ts'
import { HDR, type Sampler } from './targets.ts'
import { NONE } from './frame.ts'
import resolveShader from './shaders/post/resolve.wgsl'

// Spread evenly over the pixel, in an order that never repeats a neighbour.
const halton = (n: number, base: number) => {
  let [sum, part] = [0, 1]
  for (; n > 0; n = Math.floor(n / base)) sum += (part /= base) * (n % base)
  return sum - 0.5
}

export type Now = { time: number; world: World; camera: Camera; aspect: number }
type Axes = Pick<Camera, 'eye' | 'right' | 'up' | 'forward'>

// Each frame looks through a slightly different part of every pixel. This rebuilds a sharp full-size
// picture from the last few of them.
export function createHistory(gpu: Gpu, scene: Target, clamped: Sampler) {
  // Each frame reads the last print and writes the other.
  const prints = [target(gpu, HDR), target(gpu, HDR)] as [Target, Target]
  const pass = effect(gpu, resolveShader, {
    set: {
      scene,
      history: prints[1],
      clamped,
      params: {
        right: NONE,
        up: NONE,
        forward: NONE,
        wasRight: NONE,
        wasUp: NONE,
        wasForward: NONE,
        moved: NONE,
        carried: NONE,
        lens: [1, 1],
        wasLens: [1, 1],
        shift: [0, 0],
        wasShift: [0, 0],
        jitter: [0, 0],
        fresh: 1,
        flash: 0,
      },
    },
  })
  let count = 0
  let before: Now | undefined
  return {
    pass,
    prints,
    resize: (size: [number, number]) => prints.forEach((print) => print.resize(size)),
    // Starts a frame: its number, and how far to look past the middle of each pixel.
    next: ([width, height]: [number, number]) => {
      count++
      return { count, jitter: [halton((count % 32) + 1, 2) / width, halton((count % 32) + 1, 3) / height] as const }
    },
    // The second the last frame showed.
    was: () => before?.time,
    // Tells where the camera was one frame ago, in the axes of this one. Returns the print to draw to.
    set(now: Now, view: Axes, jitter: readonly [number, number], carried: Vec, flash: number) {
      const { time, world, camera, aspect } = now
      const fresh = !before || before.aspect !== aspect || Math.abs(before.time - time) > 1.5
      const was = fresh ? camera : before!.camera
      const { at, radius } = orbits[world.name]
      const then = { ...was, eye: mix(was.among, at, 1 / radius, -1 / radius) }
      const past: Axes = coverOf(camera, world.ground) ? onGround(then, world.ground!) : then
      const [lens, wasLens] = [lensAt(camera.fov, aspect), lensAt(was.fov, aspect)]
      const [print, earlier] = count % 2 ? prints : [prints[1], prints[0]]
      pass.set({
        history: earlier,
        params: {
          right: [...view.right, 0],
          up: [...view.up, 0],
          forward: [...view.forward, 0],
          wasRight: [...past.right, 0],
          wasUp: [...past.up, 0],
          wasForward: [...past.forward, 0],
          moved: [...mix(view.eye, past.eye, 1, -1), 0],
          carried: [...carried, 0],
          lens: [lens * aspect, lens],
          wasLens: [wasLens * aspect, wasLens],
          shift: shiftAt(camera.shift, aspect),
          wasShift: shiftAt(was.shift, aspect),
          jitter: [...jitter],
          fresh: fresh ? 1 : 0,
          flash,
        },
      })
      before = now
      return print
    },
  }
}
