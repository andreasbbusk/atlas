import { shallowRef } from 'vue'
import type { Camera } from '../story/camera.ts'
import { AIM, aimAt, onRock } from '../story/laser.ts'
import { type Vec, clamp, mix, ramp } from '../story/math.ts'
import { curious, roverAt } from '../story/scene.ts'
import { onGround } from '../story/sites.ts'
import { type Eye, type Spot, seen, through } from './screen.ts'

// The scene answers the pointer without being asked: the rover looks up, and the laser aims where it
// points.
export function createAnswers() {
  let hand = { x: 0, y: 0, at: -99 }
  const target = shallowRef<Spot>()
  let glance = 0
  let aim = AIM
  // Where the camera stands while the laser is being aimed.
  let eye: Eye | undefined

  // The rover looks straight at the viewer when the pointer is on it, and past them as it moves away.
  function turnHead(camera: Camera, time: number, much: number, delta: number, slow: (rate: number) => number) {
    const eye = { ...camera, ...onGround(camera, 'mars') }
    const { at, ahead, look } = roverAt(time)
    const head: Vec = [at[0], at[1] + 0.02, at[2]]
    const to = mix(eye.eye, head, 1, -1)
    const turn =
      Math.atan2(to[0], to[2]) -
      ((hand.x - (seen(head, eye)?.x ?? 0)) / innerWidth) * 2.4 -
      Math.atan2(ahead[0], ahead[2]) +
      look
    const goal = -much * clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -1.9, 1.9)
    // A motor turns the head: it takes its time.
    glance += clamp((goal - glance) * slow(4), -1.5 * delta, 1.5 * delta)
    if (!much && Math.abs(glance) < 0.002) glance = 0
  }
  function aimLaser(camera: Camera, slow: (rate: number) => number) {
    eye = { ...camera, ...onGround(camera, 'mars') }
    const goal = hand.at > 0 ? aimAt(eye, through(hand, eye)) : AIM
    const k = slow(9)
    aim = [aim[0] + (goal[0] - aim[0]) * k, aim[1] + (goal[1] - aim[1]) * k]
    target.value = seen(onRock(aim), eye)
  }
  return {
    target,
    given: () => ({ glance, aim }),
    point: (x: number, y: number, elapsed: number) => void (hand = { x, y, at: Math.max(elapsed, 0.001) }),
    // A tap aims at once.
    tap: () => void (aim = eye ? aimAt(eye, through(hand, eye)) : aim),
    // A finger that lifts leaves its answer up for a moment.
    lift: (elapsed: number) => void (hand.at = Math.min(hand.at, elapsed - 2.6)),
    step(delta: number, elapsed: number, moment: { camera: Camera; time: number; met: boolean }, aiming: boolean) {
      const { camera, time, met } = moment
      const slow = (rate: number) => 1 - Math.exp(-delta * rate)
      const fresh = ramp((4 - (elapsed - hand.at)) / 0.8)
      // It has time for whoever reads about it, too, unless its arm is at work.
      const free = met ? 1 : curious(time)
      if (free || glance) turnHead(camera, time, free * fresh, delta, slow)
      if (aiming) aimLaser(camera, slow)
      else target.value = eye = undefined
    },
  }
}
