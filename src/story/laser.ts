import { type Vec, clamp } from './math.ts'
import { floorAt } from './floor.ts'

// The first pulse, in seconds of the Mars shot.
export const LASER = 68.25

// Where the first spot lands unless the viewer aims elsewhere: along the rock and across it, in metres.
export const AIM: [number, number] = [-0.106, -0.074]
// The rock lies flat, half a radian round. `ROCK_TOP` is how high its face stands over the sand.
const ROCK_TURN = [Math.cos(0.5), Math.sin(0.5)] as const
const ROCK_TOP = 0.0011
const ROCK_SIZE = 0.0104

// What a line of sight from a camera on the ground meets on the rock, kept where all five spots hit it.
export function aimAt({ eye }: { eye: Vec }, way: Vec): [number, number] {
  const far = (floorAt(0, 0) + ROCK_TOP - eye[1]) / Math.min(way[1], -1e-4)
  const [x, z] = [(eye[0] + way[0] * far) / ROCK_SIZE, (eye[2] + way[2] * far) / ROCK_SIZE]
  const [c, s] = ROCK_TURN
  return [clamp(c * x + s * z, -0.2, 0.14), clamp(c * z - s * x, -0.078, 0.08)]
}
export const onRock = ([a, b]: [number, number]): Vec => {
  const [c, s] = ROCK_TURN
  return [(c * a - s * b) * ROCK_SIZE, floorAt(0, 0) + ROCK_TOP, (s * a + c * b) * ROCK_SIZE]
}

// Three pulses a second, as SuperCam fires them, and three pulses to each of five spots.
export function laserAt(t: number) {
  const since = t - LASER
  if (since < 0) return [0, 0, 0, 0]
  const spot = Math.min(4, Math.floor(since))
  const into = (since * 3) % 1
  return since < 5 ? [Math.exp(-into * 6), spot, spot + 1, into] : [0, spot, spot + 1, 0]
}
