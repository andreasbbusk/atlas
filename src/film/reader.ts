import { ref } from 'vue'
import { type Camera, type Rig, WIDE, cameraOf } from '../story/camera.ts'
import { join } from '../story/join.ts'
import { type Vec, clamp, cross, ease, mix } from '../story/math.ts'
import { facing } from '../story/pose.ts'
import { roverAt } from '../story/scene.ts'
import { onGround } from '../story/sites.ts'
import { poseAt } from '../story/timeline.ts'
import { seen } from './screen.ts'

// A spot in metres from the middle of the rover: to its left, up and ahead. Then azimuth, elevation and
// metres away.
export const looks = {
  rover: [[0, 1, 0], 222, 9, 6.2],
  head: [[-0.56, 1.95, 0.8], 236, 3, 2.3],
  arm: [[0.25, 0.6, 2.15], 222, 11, 3.5],
  wheels: [[1.1, 0.35, 0.5], 196, 8, 3.1],
  power: [[0, 1.05, -1.4], 150, 16, 3.1],
  rock: [[0, 0.1, 2.7], 232, 27, 2.6],
} satisfies Record<string, [Vec, number, number, number]>
export type Look = keyof typeof looks

const COMING = 2.6 // seconds from the story to the rover, and back
const flat = (look: Look) => {
  const [spot, az, el, away] = looks[look]
  return [...spot, az, el, Math.log(away)]
}
function spotOn(time: number, [left, up, ahead]: Vec): Vec {
  const rover = roverAt(time)
  const side = cross(rover.ahead, rover.top)
  return mix(mix(mix(rover.at, side, 1, left / 100), rover.top, 1, up / 100), rover.ahead, 1, ahead / 100)
}
// Just above the head, where the offer to read hangs.
export const overHead = (camera: Camera, time: number) =>
  seen(spotOn(time, [-0.56, 2.35, 0.7]), { ...camera, ...onGround(camera, 'mars') })

// While someone reads, the camera leaves the story and goes where the words point.
export function createReader() {
  const open = ref(false)
  // From the first step away from the story until the camera is back in it.
  const reading = ref(false)
  const look = ref<Look>('rover')
  let part = 0
  let now = flat('rover')
  let speed = now.map(() => 0)
  // How far the arm has gone out to the rock, and how fast it is moving.
  let out = 0
  let motor = 0
  return {
    open,
    reading,
    look,
    out: () => out,
    start() {
      if (!part) now = flat('rover')
      look.value = 'rover'
      open.value = reading.value = true
    },
    close: () => void (open.value = false),
    // `may` is false once the story has moved on by other means.
    step(delta: number, may: boolean) {
      if (!may) open.value = false
      part = may ? clamp(part + (open.value ? delta : -delta) / COMING, 0, 1) : 0
      reading.value = open.value || part > 0
      // The arm goes out while it is read about. Its motors start and stop gently, and take their time. It
      // folds behind whoever goes on without waiting for it.
      const wanted = open.value && look.value === 'arm' ? 1 : 0
      motor += (clamp(wanted - out, -0.2, 0.2) - motor) * (1 - Math.exp(-4 * delta))
      out = clamp(out + motor * delta, 0, 1)
      if (!wanted && out < 0.001) out = 0
      // A heavy camera on a spring that never swings past.
      const goal = flat(look.value)
      speed = speed.map((v, k) => v + (6.8 * (goal[k]! - now[k]!) - 5.2 * v) * delta)
      now = now.map((v, k) => v + speed[k]! * delta)
    },
    camera(time: number, rig: Rig, aspect: number) {
      if (!part) return
      const [x, y, z, az, el, away] = now as [number, number, number, number, number, number]
      // The rover moves over for the article, as worlds do for their words. On a narrow screen, far up.
      const shift = aspect < WIDE ? 0.85 : 0.42
      const here = { ...facing('mars', spotOn(time, [x, y, z]), az, el, Math.exp(away) / 100, 0, 43), shift }
      return cameraOf(join(poseAt(time), here, ease(part), { ground: true }, { ground: true }), 'Mars', rig)
    },
  }
}
