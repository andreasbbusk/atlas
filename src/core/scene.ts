import { animate } from 'motion'
import { effect, frame, init, sampler, surface, texture } from 'vgpu'
import shader from './planet.wgsl'
import { detailMap, focusRadius, surfaceMap } from './bodies'
import {
  DESIGN_ASPECT,
  clamp,
  effectsAt,
  flight,
  moonAt,
  shots,
  viewScale,
} from './journey'
import { textureCache } from '../render/textures'

export type View = {
  position: number
  cooling: number
  reveal: number
  // Light angle in degrees, set by the dial in focus mode.
  angle: number
  aim: number[]
  centre: { x: number; y: number; size: number }
  zoom: number
  // Seconds since the last frame; zero while paused.
  delta: number
}

export async function createScene(
  canvas: HTMLCanvasElement,
  fail: (error: unknown) => void,
) {
  const gpu = await init()
  gpu.onError(fail)
  gpu.lost.then(fail)
  async function load(file: string) {
    const response = await fetch('/maps/' + file)
    if (!response.ok) throw new Error(`Could not load ${file}: ${response.status}`)
    // Decode off the main thread. Copying from an <img> decodes it again, synchronously.
    // Keep straight alpha so the ring's transparent edges keep their colour.
    const img = await createImageBitmap(await response.blob(), {
      premultiplyAlpha: 'none',
    })
    if (gpu.disposed) {
      img.close()
      return
    }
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
    img.close()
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
          flareSource: [0, 0, 0, 0],
          bodies: [3, 3],
          aspect: 1,
          travel: 0,
          elapsed: 0,
          cooling: 0,
          reveal: 0,
          look: [0, 0, 0, 0],
          aim: [0, 0, 0, 0],
          centre: [0.5, 0.5],
          spin: 0,
          tilt: 0,
          focus: 0,
          angle: 0,
          veil: 0,
          night: 0,
          homeSun: 0,
          flare: 0,
          subject: -1,
          moonBody: 9,
          focusRadius: 0.37,
        },
      },
    })
    const maps = textureCache(load, fail)
    let elapsed = 0
    let spin = 0
    let tilt = 0
    let lastPosition = 0
    let lastReveal = 0
    let focused = false
    let subject = -1
    let focus = 0
    let drawnFocus = 0
    let animation: ReturnType<typeof animate> | undefined
    let previous = -1
    return {
      get moving() {
        return animation?.state === 'running' || drawnFocus !== focus
      },
      focus(body: number | undefined, reduced: boolean) {
        animation?.stop()
        focused = body !== undefined
        if (body !== undefined) {
          if (body !== subject) focus = 0
          subject = body
        }
        // Reverse from the current frame if the user backs out mid-flight.
        const target = Number(focused)
        if (reduced || focus === target) focus = target
        else
          animation = animate(focus, target, {
            duration:
              (focused ? 1.12 : 0.95) * Math.sqrt(Math.abs(target - focus)),
            ease: [0.45, 0, 0.22, 1],
            onUpdate: (value) => {
              focus = value
            },
          })
      },
      rotate(dx: number, dy: number) {
        spin += dx
        tilt = clamp(tilt + dy, -1.4, 1.4)
      },
      render({
        position,
        cooling,
        reveal,
        angle,
        delta,
        aim,
        centre,
        zoom,
      }: View) {
        const aspect = canvas.clientWidth / canvas.clientHeight
        const [a, b] = flight(position, cooling, aspect)
        const first = a!
        const second = b ?? first
        const pair = Math.floor(position)
        if (pair !== previous) {
          previous = pair
          // Keep the next approach and the return trip ready.
          const files = []
          for (const shot of [
            shots[pair - 1],
            first,
            second,
            shots[pair + 2],
          ]) {
            if (!shot) continue
            files.push(surfaceMap(shot.body))
            const detail = detailMap(shot.body)
            if (detail) files.push(detail)
          }
          maps.keep(files)
        }
        const globe = maps.get(surfaceMap(first.body))
        const neighbor =
          second.radius === 0 ? globe : maps.get(surfaceMap(second.body))
        const layer = detailMap(first.body) ?? detailMap(second.body)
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
        if (travel && !focused && focus > 0) {
          animation?.stop()
          focus = 0
        }
        const scale = viewScale(position, aspect)
        const mark = (s: typeof first) => [s.x, s.y, s.radius * scale, s.phase]
        const firstMark = mark(first)
        const secondMark = b ? mark(b) : [0, 0, 0, 0]
        const moon = moonAt(position, aspect)
        const story = effectsAt(position)
        planet.set({
          globe,
          neighbor,
          detail,
          params: {
            aspect,
            angle: (angle * Math.PI) / 180,
            elapsed,
            cooling,
            reveal,
            look: [...first.look, ...second.look],
            aim: [...aim, zoom * centre.size],
            centre: [centre.x, centre.y],
            spin: spin + 0.017 * Math.sin(elapsed * 0.17),
            tilt,
            travel: position,
            bodies: [first.body, second.body],
            first: firstMark,
            second: secondMark,
            moon: [
              moon.x,
              moon.y,
              moon.radius * Math.min(1, aspect / DESIGN_ASPECT),
              moon.phase,
            ],
            moonBody: moon.body,
            subject,
            focus,
            focusRadius: focusRadius(subject < 0 ? first.body : subject),
            veil: story.veil,
            night: story.night,
            homeSun: story.homeSun,
            flare: story.flare,
            flareSource:
              story.flareFrom === 'limb'
                ? [
                    firstMark[0]! + (0.775 * firstMark[2]!) / aspect,
                    firstMark[1]! - 0.659 * firstMark[2]!,
                    0,
                    0,
                  ]
                : story.flareFrom === 'first'
                  ? firstMark
                  : secondMark,
          },
        })
        frame(gpu, (f) => f.pass(output, planet))
        drawnFocus = focus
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
