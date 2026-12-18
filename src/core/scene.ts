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

function surfaceFile(id: number) {
  return (id === 3 ? 'earth_daymap' : bodies[id]!.name.toLowerCase()) + '.jpg'
}
const detailFiles: Record<number, string> = {
  2: 'venus_clouds.jpg',
  4: 'mars_elevation.png',
}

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
          elapsed: 0,
          cooling: 0,
          reveal: 0,
          look: [0, 0, 0, 0],
          inspection: [0, 0],
          spin: 0,
          tilt: 0,
          focus: 0,
          angle: 0,
        },
      },
    })
    const maps = new Map<string, Texture>()
    const loading = new Set<string>()
    let wanted = new Set<string>()
    let elapsed = 0
    let spin = 0
    let tilt = 0
    let lastPosition = 0
    let lastReveal = 0
    let focused = false
    let inspection: [number, number] = [0, 0]
    let animation: ReturnType<typeof animate> | undefined
    let previous = -1
    return {
      get moving() {
        return animation?.state === 'running'
      },
      focus(value: boolean, reduced: boolean) {
        focused = value
        if (value) inspection = [0, 0]
        animation?.stop()
        if (reduced) planet.set({ params: { focus: +value } })
        else
          animation = animate(
            planet,
            { 'params.focus': [+!value, +value] },
            { duration: 0.65, ease: [0.77, 0, 0.175, 1] },
          )
      },
      render(
        position: number,
        cooling: number,
        reveal: number,
        delta: number,
        angle: number,
        dx = 0,
        dy = 0,
      ) {
        const aspect = canvas.clientWidth / canvas.clientHeight
        const [a, b] = flight(position, cooling, aspect)
        const first = a!
        const second = b ?? first
        const pair = Math.floor(position)
        if (pair !== previous) {
          previous = pair
          // Keep the next approach and the return trip ready without retaining every 4K map.
          wanted = new Set()
          for (const shot of [
            shots[pair - 1],
            first,
            second,
            shots[pair + 2],
          ]) {
            if (!shot) continue
            wanted.add(surfaceFile(shot.body))
            const detail = detailFiles[shot.body]
            if (detail) wanted.add(detail)
          }
          for (const [file, map] of maps) {
            if (!wanted.has(file)) {
              map.destroy()
              maps.delete(file)
            }
          }
          for (const file of wanted) {
            if (maps.has(file) || loading.has(file)) continue
            loading.add(file)
            load(file)
              .then((map) => {
                loading.delete(file)
                if (!map) return
                if (wanted.has(file)) maps.set(file, map)
                else map.destroy()
              })
              .catch((error) => {
                loading.delete(file)
                if (wanted.has(file)) fail(error)
              })
          }
        }
        const globe = maps.get(surfaceFile(first.body))
        const neighbor =
          second.radius === 0 ? globe : maps.get(surfaceFile(second.body))
        const layer = detailFiles[first.body] ?? detailFiles[second.body]
        const detail = layer ? maps.get(layer) : globe
        if (!globe || !neighbor || !detail) return false
        elapsed += delta
        // Release a manual rotation during the flight, before the next scene.
        const travel =
          Math.abs(position - lastPosition) + Math.abs(reveal - lastReveal)
        const retain = Math.max(0, 1 - 12 * travel)
        lastReveal = reveal
        lastPosition = position
        spin *= retain
        tilt *= retain
        if (travel) inspection = [0, 0]
        if (focused) {
          inspection[0] -= dx
          inspection[1] = Math.max(-1.4, Math.min(1.4, inspection[1] + dy))
        } else {
          spin += dx
          tilt = Math.max(-1.4, Math.min(1.4, tilt + dy))
        }
        // Keep the opening horizon at the same height as the viewport narrows.
        const scale = 1 - Math.min(1, position) * Math.max(0, 1 - aspect / 1.55)
        const mark = (s: typeof first) => [s.x, s.y, s.radius * scale, s.phase]
        planet.set({
          globe,
          neighbor,
          detail,
          params: {
            aspect,
            angle: angle * Math.PI / 180,
            elapsed,
            cooling,
            reveal,
            look: [...first.look, ...second.look],
            inspection,
            spin: spin + 0.017 * Math.sin(elapsed * 0.17),
            tilt,
            travel: position,
            bodies: [first.body, second.body],
            first: mark(first),
            moon: moonAt(position, aspect),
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
