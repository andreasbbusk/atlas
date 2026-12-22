import { type Vec, curve } from './math.ts'
import { type Marks, move } from './moves.ts'
import { facing } from './pose.ts'

const GROUND = 0.3
export function fallAt(t: number): Vec {
  return [
    curve(
      [
        [19.46, 12],
        [30.6, 4],
        [44.5, 1.7],
      ],
      t,
    ),
    curve(
      [
        [19.46, 116],
        [20.8, 104],
        [23.1, 72],
        [26, 66],
        [29.7, 54.6],
        [33.2, 47],
        [37.5, 27.4],
        [41.9, 5.6],
        [44.5, GROUND],
      ],
      t,
    ),
    curve(
      [
        [19.46, -34],
        [30.6, -12],
        [44.5, 0],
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
