import { type Vec, Y, curve, ease, mix, unit } from './math.ts'
import { floorAt } from './floor.ts'
import { laserAt } from './laser.ts'
import { type Marks, move } from './moves.ts'
import { facing } from './pose.ts'

// Perseverance comes up the valley in a long bend and stops in front of its rock. jezero.wgsl
// lays the wheel tracks along the same curve.
export const ROUTE = { to: [0.026, 0.006] as const, way: [-0.9902, -0.14] as const }
const LONG = 0.085
const along = (t: number) =>
  -LONG *
  (1 -
    curve(
      [
        [42.93, 0],
        [45.71, 0.05],
        [49.5, 0.3],
        [54.81, 0.76],
        [58.06, 0.97],
        [60, 1],
      ],
      t,
    ))
function wayAt(s: number) {
  const [[x, z], [a, b]] = [ROUTE.to, ROUTE.way]
  const [off, slope] = [0.028 * (1 - Math.cos(13 * s)), 0.364 * Math.sin(13 * s)]
  return { x: x + a * s + b * off, z: z + b * s - a * off, ahead: unit([a + b * slope, 0, b - a * slope]) }
}

// azimuth, elevation, distance, rise, and 0 for the rover or 1 for its rock
export const valley = (marks: Marks) =>
  move(
    marks.map(([t, az, el, away, ...rest]) => [t!, az!, el!, Math.log(away!), ...rest]),
    (t, az, el, away, rise, k) => valleyFrom(t, az!, el!, Math.exp(away!), rise, k),
    { ground: true },
  )
const CRATER: Vec = [9, 0, 0]
export const valleyFrom = (t: number, az: number, el: number, away: number, rise = 5, k = 1) => {
  const { x, z } = wayAt(along(t))
  const near = mix([x, floorAt(x, z) + 0.009, z], [0, floorAt(0, 0) + 0.0006, 0], 1 - k, k)
  // From high up it is the whole crater that matters.
  const high = ease((Math.log(away) - Math.log(2)) / Math.log(30))
  return facing('mars', mix(near, CRATER, 1 - high, high), az, el, away, rise, 43)
}

// Metres a second.
const speedAt = (t: number) => (along(t + 0.05) - along(t - 0.05)) * 1000

const FOLDED: Vec = [1.05, -3.32, -3.32]
// The arm all the way out, for whoever reads about it: from folded to over the rock, then straight down
// until its tools are four centimetres off the stone. Shoulder, elbow and wrist.
export const reachOf = (out: number) =>
  FOLDED.map((folded, k) =>
    curve(
      [
        [0, folded],
        [0.65, [0.8, -2.45, -Math.PI][k]!],
        [1, [0.52, -2.54, -Math.PI][k]!],
      ],
      out,
    ),
  ) as Vec
// From here on the story has folded the arm, and it is free to reach.
const FREE = 86.5

// The rover at a second of the Mars shot. `out` is how far the arm has been sent out to the rock.
export function roverOn(t: number, out = 0) {
  const s = along(t)
  const { x, z, ahead } = wayAt(s)
  // It rests on all six wheels: level the body with the ground under its corners.
  const side: Vec = [ahead[2], 0, -ahead[0]]
  const under = (a: number, b: number) => floorAt(x + ahead[0] * a + side[0] * b, z + ahead[2] * a + side[2] * b)
  const [front, back, one, other] = [under(0.0113, 0), under(-0.0113, 0), under(0, 0.011), under(0, -0.011)]
  // Small stones pass under the wheels.
  const rattle = Math.min(1, speedAt(t)) * 0.0012
  const pitch = (front - back) / 0.0226 + rattle * Math.sin(s * 1900)
  const roll = (one - other) / 0.022 + rattle * Math.sin(s * 1370 + 1)
  const top = unit(mix(mix(Y, ahead, 1, -pitch), side, 1, -roll))
  // Shoulder, elbow and wrist: folded for the road, then reaching down to the rock.
  const told = (
    [
      [FOLDED[0], 1.1],
      [FOLDED[1], -2.44],
      [FOLDED[2], -Math.PI],
    ] as const
  ).map(([from, to]) =>
    curve(
      [
        [73.1, from],
        [77.1, to],
        [83.9, to],
        [86.8, from],
      ],
      t,
    ),
  ) as Vec
  return {
    // The wheels sink a centimetre into the sand.
    at: [x, (front + back + one + other) / 4 - 0.0001, z] as Vec,
    ahead: unit(mix(ahead, Y, 1, pitch)),
    top,
    // It looks about on the way, then at the rock.
    look: curve(
      [
        [46.47, 0],
        [48.74, 0.5],
        [50.86, 0.5],
        [53.5, -0.35],
        [55.44, -0.35],
        [58.06, 0.29],
      ],
      t,
    ),
    gone: (s + LONG) * 100,
    arm: mix(told, mix(reachOf(t < FREE ? 0 : out), FOLDED, 1, -1), 1, 1),
    dust: Math.min(1, speedAt(t) / 0.6),
    laser: laserAt(t),
  }
}

// While the rover drives, it may look at the viewer. Then it has a rock to look at.
export const curiousOn = (t: number) => ease((t - 47.23) / 1.5) * ease((58.06 - t) / 2)
