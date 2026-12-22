import { type Gpu, effect } from 'vgpu'
import { type WorldName, names, orbits, sunFrom } from '../story/orbits.ts'
import { mix } from '../story/math.ts'
import { moon } from '../story/moon.ts'
import { type Frame, BLIND, NONE, type Sight } from './frame.ts'
import { globes } from './files.ts'
import { loadMap } from './maps.ts'
import type { Map2D, Sampler } from './targets.ts'
import spaceShader from './shaders/space/space.wgsl'

// The view from space. `LEVELS` are the smaller copies of each map, for distant views.
export async function createSpace(
  gpu: Gpu,
  wrapped: Sampler,
  levels: number,
  get: (file: string) => Map2D | undefined,
) {
  const [clouds, cities, rings, sky] = (await Promise.all([
    loadMap(gpu, 'earth_clouds.jpg', levels),
    loadMap(gpu, 'earth_nightmap.jpg', levels),
    loadMap(gpu, 'ring.png'),
    loadMap(gpu, 'milky_way.webp', levels),
  ])) as [Map2D, Map2D, Map2D, Map2D]
  const pass = effect(gpu, spaceShader, {
    set: {
      clouds,
      cities,
      rings,
      sky,
      region: sky,
      nearby: sky,
      smooth_sampler: wrapped,
      params: {
        camera: BLIND,
        sun: NONE,
        axis: NONE,
        among: NONE,
        worlds: names.map(() => NONE),
        moon: NONE,
        touch: NONE,
        id: 3,
        elapsed: 0,
        chart: 0,
        zone: 0,
        age: 0,
      },
    },
  })
  // The maps of a world, or nothing while one is on its way.
  function layers(name: WorldName) {
    const files = globes[name]
    const maps = files.map(get)
    if (maps.some((map) => !map)) return
    const [globe, detail = globe, region = sky, nearby = sky] = maps
    return { globe: globe!, detail: detail!, region, nearby }
  }
  return {
    pass,
    ready: (name: WorldName) => !!layers(name),
    set(
      { world, camera, spun, elapsed, chart, zone, age, glow, touch = [0, 0, 0] }: Frame,
      sight: Sight,
      height: number,
    ) {
      const away = Math.hypot(...camera.among)
      const pixel = (2 * sight.lens[1]!) / height
      // A world close enough to have a shape needs no point of light.
      const dot = (name: WorldName) => {
        const { at, radius } = orbits[name]
        const wide = radius / Math.hypot(...mix(at, camera.among, 1, -1)) / pixel
        return [...at, (glow[name] ?? 0) * Math.max(0, 1 - Math.max(0, wide - 1) / (name === world.name ? 9 : 1))]
      }
      pass.set({
        ...layers(world.name)!,
        params: {
          camera: sight,
          sun: [...sunFrom(world.name), (0.00465 * 1.5) / away],
          axis: [...world.axis, world.lon - spun],
          among: [...camera.among, Math.min(1.1, away ** -0.4)],
          worlds: names.map(dot),
          moon: [...moon.at, moon.radius],
          touch: [...touch, 0],
          // The shader counts them outwards from the Sun.
          id: names.indexOf(world.name) + 1,
          elapsed,
          chart,
          zone,
          age,
        },
      })
    },
  }
}
