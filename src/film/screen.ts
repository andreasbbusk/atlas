import { type Camera, lensAt, shiftAt } from '../story/camera.ts'
import { type Vec, dot, mix, unit } from '../story/math.ts'
import { type WorldName, orbits } from '../story/orbits.ts'

export type Spot = { x: number; y: number }
export type Eye = Pick<Camera, 'eye' | 'right' | 'up' | 'forward' | 'fov' | 'shift'>

function lens({ fov, shift }: Eye) {
  const aspect = innerWidth / innerHeight
  const [x, y] = shiftAt(shift, aspect)
  const high = lensAt(fov, aspect)
  return { wide: high * aspect, high, x, y }
}
// Where a way out from the camera meets the screen, in CSS pixels.
export function project(to: Vec, eye: Eye): Spot | undefined {
  const depth = dot(to, eye.forward)
  if (depth <= 0) return
  const l = lens(eye)
  return {
    x: ((dot(to, eye.right) / depth / l.wide + l.x) / 2 + 0.5) * innerWidth,
    y: (0.5 - (dot(to, eye.up) / depth / l.high + l.y) / 2) * innerHeight,
  }
}
// And the way out through a spot of the screen.
export function through({ x, y }: Spot, eye: Eye): Vec {
  const l = lens(eye)
  const [a, b] = [((x / innerWidth) * 2 - 1 - l.x) * l.wide, (1 - (y / innerHeight) * 2 - l.y) * l.high]
  return unit(mix(mix(eye.forward, eye.right, 1, a), eye.up, 1, b))
}
// A spot measured from the camera, for one on the ground and for a world among the orbits.
export const seen = (at: Vec, eye: Eye) => project(mix(at, eye.eye, 1, -1), eye)
export const place = (name: WorldName, camera: Camera) => project(mix(orbits[name].at, camera.among, 1, -1), camera)
