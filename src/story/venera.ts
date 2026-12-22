import { type Vec, curve } from './math.ts'
import { type Marks, move } from './moves.ts'
import { facing } from './pose.ts'

const GROUND = 0.35
export function fallAt(t: number): Vec {
  return [
    curve(
      [
        [30, 12],
        [46, 4],
        [62, 1.7],
      ],
      t,
    ),
    curve(
      [
        [30, 116],
        [33, 104],
        [36.5, 72],
        [40.5, 66],
        [45, 54.6],
        [49, 47],
        [54, 27.4],
        [59, 5.6],
        [62, GROUND],
      ],
      t,
    ),
    curve(
      [
        [30, -34],
        [46, -12],
        [62, 0],
      ],
      t,
    ),
  ]
}

// azimuth, elevation, distance, lift, rise. `lift` is how high on Venera the camera aims: six is
// halfway up to its parachute.
export const probe = (marks: Marks) =>
  move(
    marks.map(([t, az, el, away, ...rest]) => [t!, az!, el!, Math.log(away!), ...rest]),
    (t, az, el, away, lift, rise) => probeFrom(t, az!, el!, Math.exp(away!), lift, rise),
    { ground: true },
  )
export const probeFrom = (t: number, az: number, el: number, away: number, lift = 1.2, rise = 6) => {
  const [x, y, z] = fallAt(t)
  return facing('venus', [x, y + lift, z], az, el, away, rise)
}
