import { frame, init, sampler, surface, target } from 'vgpu'
import { lensAt, shiftAt } from '../story/camera.ts'
import { type Vec, mix } from '../story/math.ts'
import { type Place, coverOf, onGround } from '../story/sites.ts'
import type { World } from '../story/worlds.ts'
import { bake } from './bake.ts'
import { globes } from './files.ts'
import type { Frame, Sight } from './frame.ts'
import type { Ground, Kit } from './ground.ts'
import { createHistory } from './history.ts'
import { loadMap } from './maps.ts'
import { createMars } from './mars.ts'
import { createPost } from './post.ts'
import { createQuality } from './quality.ts'
import { createRings } from './rings.ts'
import { createSpace } from './space.ts'
import { HDR, SHADOW } from './targets.ts'
import { textureCache } from './textures.ts'
import { createVenus } from './venus.ts'

// Mip levels for planet maps: 4096 pixels down to 32.
const LEVELS = 8

export async function createRenderer(canvas: HTMLCanvasElement, fail: (error: unknown) => void) {
  const gpu = await init()
  gpu.onError(fail)
  gpu.lost.then(fail)
  try {
    const maps = textureCache((file) => loadMap(gpu, file, LEVELS, true), fail)
    const linear = { magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' } as const
    const clamped = sampler(gpu, linear)
    const output = surface(gpu, canvas, { dpr: [1, 2] })
    const scene = target(gpu, HDR)
    const kit: Kit = {
      gpu,
      fail,
      get: maps.get,
      clamped,
      tiling: sampler(gpu, { ...linear, addressModeU: 'repeat', addressModeV: 'repeat' }),
      tile: bake(gpu, 1024, 0),
      under: target(gpu, HDR),
      machine: target(gpu, { ...HDR, depth: 'depth32float', clearColor: [0, 0, 0, 0] }),
      shadow: target(gpu, SHADOW),
    }
    const space = await createSpace(gpu, sampler(gpu, { ...linear, addressModeU: 'repeat' }), LEVELS, maps.get)
    const grounds: Record<Place, Ground> = { venus: createVenus(kit), mars: createMars(kit), rings: createRings(kit) }
    frame(gpu, (f) => {
      for (const ground of Object.values(grounds)) ground.warm(f, scene)
    })
    const history = createHistory(gpu, scene, clamped)
    const post = createPost(gpu, history.prints[0], clamped)
    const quality = createQuality()

    // Fetch what this moment needs, and the worlds beside it. Machines arrive while the story is
    // still on its way to them.
    let wanted = ''
    function want(worlds: World[]) {
      const key = worlds.map((w) => w.name).join()
      if (key === wanted) return
      wanted = key
      maps.keep(worlds.flatMap((w) => [...globes[w.name], ...(w.ground ? grounds[w.ground].files : [])]))
      for (const { ground } of worlds) if (ground) grounds[ground].fetch()
    }
    return {
      // False while the maps for this moment are still on their way.
      render(moment: Frame) {
        const { world, camera, next, time, elapsed } = moment
        const ground = world.ground && grounds[world.ground]
        want([world, ...next])
        const cover = coverOf(camera, world.ground)
        if (cover < 1 && !space.ready(world.name)) return false
        if (cover && !ground!.ready()) return false
        const kind = cover ? 'ground' : 'space'
        quality.pace(performance.now(), kind)

        const [width, height] = [canvas.clientWidth, canvas.clientHeight]
        if (!width || !height) return true
        const aspect = width / height
        const view = cover ? onGround(camera, world.ground!) : camera
        const dpr = Math.min(devicePixelRatio, 2)
        // Clouds are soft: fewer pixels cost nothing to the eye. A coarse screen has fewer to begin
        // with, and shows every one of them.
        const soft = cover && world.ground === 'venus' && view.eye[1] > 14 ? 0.8 : 1
        const share = Math.min(1, (quality.share[kind] * soft * 2) / dpr)
        const size = (k: number): [number, number] => [
          Math.max(8, Math.round(width * k)),
          Math.max(8, Math.round(height * k)),
        ]
        const pixels = size(dpr * share)
        for (const to of [scene, kit.under, kit.machine]) to.resize(pixels)
        history.resize(size(dpr))
        post.resize(size, aspect)

        const tangent = lensAt(camera.fov, aspect)
        const shift = shiftAt(camera.shift, aspect)
        const { count, jitter } = history.next(pixels)
        // The scenes take the shift for the words together with the jitter.
        const sight = ({ eye, right, up, forward }: Record<'eye' | 'right' | 'up' | 'forward', Vec>): Sight => ({
          eye: [...eye, (1.7 * tangent) / pixels[1]],
          right: [...right, jitter[0] * 2 - shift[0]],
          up: [...up, -jitter[1] * 2 - shift[1]],
          forward: [...forward, count % 64],
          lens: [tangent * aspect, tangent],
        })
        if (cover < 1) space.set(moment, sight(camera), pixels[1])
        if (cover) ground!.set(moment, sight(view), cover)

        // How far its machine has moved since the last frame.
        const carried: Vec = cover ? mix(ground!.at(time), ground!.at(history.was() ?? time), 1, -1) : [0, 0, 0]
        const flash = cover ? ground!.flash(time) * cover : 0
        const print = history.set({ time, world, camera, aspect }, view, jitter, carried, flash)
        post.set(print, { aspect, elapsed, flash })
        frame(gpu, (f) => {
          if (cover < 1) f.pass(cover ? kit.under : scene, space.pass)
          if (cover) ground!.draw(f, scene)
          f.pass(print, history.pass)
          post.draw(f, output)
        })
        return true
      },
      dispose: () => gpu.dispose(),
    }
  } catch (error) {
    gpu.dispose()
    throw error
  }
}
