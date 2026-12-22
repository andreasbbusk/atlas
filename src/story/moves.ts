import { clamp, curve, polar } from './math.ts'
import type { WorldName } from './orbits.ts'
import { type Pose, among, around } from './pose.ts'

// A move follows one subject, described by a few plain numbers: an angle, a distance. Each runs
// one way as far as it can, so the camera draws a clean arc.
export type Move = { from: number; to: number; at: (t: number) => Pose; far?: boolean; ground?: boolean }
export type Marks = readonly (readonly number[])[]
const WIDE_OF = 0.9
// Past its last mark a move coasts to a stop.
const coast = (t: number) => Math.sign(t) * 2.5 * (1 - Math.exp(-Math.abs(t) / 2.5))
// The numbers at a moment: smooth through every mark, and still moving past the last one, so
// one move flows into the next.
function flow(marks: Marks, t: number) {
  const [first, last] = [marks[0]![0]!, marks.at(-1)![0]!]
  const wide = Math.min(WIDE_OF, Math.abs(t - first), Math.abs(last - t))
  return marks[0]!.slice(1).map((_, k) => {
    const track = marks.map((m) => [m[0]!, m[k + 1]!] as const)
    const at = (time: number) => {
      const inside = clamp(time, first, last)
      const [a, b] = time < first ? [track[0]!, track[1]!] : [track.at(-2)!, track.at(-1)!]
      return curve(track, inside) + ((b[1] - a[1]) / (b[0] - a[0])) * coast(time - inside)
    }
    return (
      [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].reduce(
        (sum, u) => sum + at(t + u * wide) * (1 - Math.abs(u) * 0.8),
        0,
      ) / 5
    )
  })
}
export const move = (marks: Marks, at: (t: number, ...n: number[]) => Pose, kind: Partial<Move> = {}): Move => ({
  from: marks[0]![0]!,
  to: marks.at(-1)![0]!,
  at: (t) => at(t, ...flow(marks, t)),
  ...kind,
})
// azimuth, elevation, distance in radii, shift, field of view, pitch
export const orbit = (name: WorldName, marks: Marks) =>
  move(
    marks.map(([t, az, el, r, shift, fov = 34, pitch = 0]) => [t!, az!, el!, Math.log(r! - 1), shift!, fov, pitch]),
    (_, az, el, h, shift, fov, pitch) => around(name, az!, el!, 1 + Math.exp(h!), fov!, shift!, pitch!),
  )

// The two viewpoints over the orbits. Every flight between worlds passes through one, and the
// story changes worlds there, while both are points of light.
export const near = (name: WorldName, marks: Marks) =>
  move(marks, (_, drift) => among(name, polar(98 + drift!, 40, 5.6), [0, -0.1, 0], 36, 0.4), { far: true })
export const far = (name: WorldName, marks: Marks) =>
  move(marks, (_, drift) => among(name, polar(150 + drift!, 24, 36), [0, -1, 0], 36, 0.42), { far: true })
