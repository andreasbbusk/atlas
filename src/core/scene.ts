import { animate } from 'motion'
import { vgpuEffect } from 'motion/vgpu'
import {
  effect,
  frame,
  init,
  sampler,
  surface,
  texture,
  type Texture,
} from 'vgpu'
import shader from './planet.wgsl'
import { bodies } from './bodies'
import { flight, moonAt, shots } from './journey'

animate.addEffect(vgpuEffect)

export async function createScene(
  canvas: HTMLCanvasElement,
  fail: (error: unknown) => void,
) {
  const gpu = await init()
  gpu.onError(fail)
  gpu.lost.then(fail)
  async function load(file: string) {
    const img = new Image()
    img.src = '/maps/' + file
    await img.decode()
    if (gpu.disposed) return
    const map = texture(gpu, {
      kind: '2d',
      size: [img.width, img.height],
      format: 'rgba8unorm',
      usage: ['texture_binding', 'copy_dst', 'render_attachment'],
    })
    gpu.device.gpu.queue.copyExternalImageToTexture(
      { source: img },
      { texture: map.gpu },
      map.size,
    )
    return map
  }

  try {
    const output = surface(gpu, canvas, { dpr: [1, 1.5] })
    const [clouds, cities, rings, europa, enceladus] = await Promise.all(
      [
        'earth_clouds.jpg',
        'earth_nightmap.jpg',
        'ring.png',
        'europa.jpg',
        'enceladus.jpg',
      ].map(load),
    )
    const planet = effect(gpu, shader, {
      set: {
        clouds,
        cities,
        rings,
        europa,
        enceladus,
        linearSampler: sampler(gpu, {
          magFilter: 'linear',
          minFilter: 'linear',
          addressModeU: 'repeat',
        }),
        params: {
          first: [0, 0, 0, 0],
          moon: [0, 0, 0, 0],
          second: [0, 0, 0, 0],
          bodies: [3, 3],
          aspect: 1,
          travel: 0,
          spin: 0,
          tilt: 0.14,
          focus: 0,
        },
      },
    })
    const maps = new Map<number, Texture>()
    const loading = new Set<number>()
    let wanted = new Set<number>()
    let spin = -0.235
    let tilt = 0.14
    let animation: ReturnType<typeof animate> | undefined
    let previous = -1
    return {
      get moving() {
        return animation?.state === 'running'
      },
      focus(value: boolean, reduced: boolean) {
        animation?.stop()
        if (reduced) planet.set({ params: { focus: +value } })
        else
          animation = animate(
            planet,
            { 'params.focus': [+!value, +value] },
            { duration: 0.65, ease: [0.77, 0, 0.175, 1] },
          )
      },
      render(position: number, delta: number, dx = 0, dy = 0) {
        const [a, b] = flight(position)
        const first = a!
        const second = b ?? first
        const pair = Math.floor(position)
        if (pair !== previous) {
          previous = pair
          // Keep the next approach and the return trip ready without retaining every 4K map.
          wanted = new Set([first.body, second.body])
          for (const shot of [shots[pair - 1], shots[pair + 2]])
            if (shot) wanted.add(shot.body)
          for (const [id, map] of maps) {
            if (!wanted.has(id)) {
              map.destroy()
              maps.delete(id)
            }
          }
          for (const id of wanted) {
            if (maps.has(id) || loading.has(id)) continue
            loading.add(id)
            const file =
              id === 3 ? 'earth_daymap' : bodies[id]!.name.toLowerCase()
            load(file + '.jpg')
              .then((map) => {
                loading.delete(id)
                if (!map) return
                if (wanted.has(id)) maps.set(id, map)
                else map.destroy()
              })
              .catch((error) => {
                loading.delete(id)
                if (wanted.has(id)) fail(error)
              })
          }
        }
        const globe = maps.get(first.body)
        const neighbor = second.radius === 0 ? globe : maps.get(second.body)
        if (!globe || !neighbor) return false
        spin += delta * 0.003 + dx
        tilt = Math.max(-1.4, Math.min(1.4, tilt + dy))
        const aspect = canvas.clientWidth / canvas.clientHeight
        // Keep the opening horizon at the same height as the viewport narrows.
        const scale = 1 - Math.min(1, position) * Math.max(0, 1 - aspect / 1.55)
        const mark = (s: typeof first) => [s.x, s.y, s.radius * scale, s.phase]
        planet.set({
          globe,
          neighbor,
          params: {
            aspect,
            spin,
            tilt,
            travel: position,
            bodies: [first.body, second.body],
            first: mark(first),
            moon: moonAt(position),
            second: b ? mark(b) : [0, 0, 0, 0],
          },
        })
        frame(gpu, (f) => f.pass(output, planet))
        return true
      },
      dispose() {
        animation?.stop()
        gpu.dispose()
      },
    }
  } catch (error) {
    gpu.dispose()
    throw error
  }
}
