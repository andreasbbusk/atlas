import { type Vec, cross, mix, rad, unit } from './math.ts'
import { type WorldName, orbits } from './orbits.ts'
import { type Pose, from } from './pose.ts'

// What the viewer adds: which way they lean to look around, in radians, how hard they press,
// and a clock for rough air that runs on while the story waits.
export type Rig = { yaw: number; pitch: number; press: number; beat: number }

// The camera for a pose, in radii of a world and measured from its middle.
export function cameraOf(p: Pose, world: WorldName, rig?: Rig, push = 0, beat = 0) {
  const { fov, shift, target, ...own } = from(world, p)
  let { eye, right, up, forward } = own
  if (rig && (rig.yaw || rig.pitch)) {
    // Looking around turns the camera about what it looks at, so that stays in the middle.
    const away = Math.hypot(...mix(eye, target, 1, -1))
    const middle = mix(eye, forward, 1, away)
    const aside = mix(forward, right, Math.cos(rig.yaw), Math.sin(rig.yaw))
    right = unit(cross(aside, up))
    forward = mix(aside, up, Math.cos(rig.pitch), -Math.sin(rig.pitch))
    up = cross(right, forward)
    eye = mix(middle, forward, 1, -away)
  }
  // Rough air.
  if (push) {
    const [a, b, c] = [17, 13, 9].map(
      (f, k) => push * (Math.sin(beat * f + k) + 0.6 * Math.sin(beat * f * 0.43 + k * 2)),
    ) as Vec
    forward = unit(mix(mix(forward, right, 1, a), up, 1, b))
    right = unit(cross(forward, mix(up, right, 1, c * 0.6)))
    up = cross(right, forward)
  }
  const { at, radius } = orbits[world]
  return {
    right,
    up,
    forward,
    eye,
    height: Math.hypot(...eye) - 1,
    // The picture tightens a little when the viewer presses.
    fov: fov * rad * (1 - 0.035 * (rig?.press ?? 0)),
    shift,
    // The same spot measured from the Sun.
    among: mix(at, eye, 1, radius),
  }
}
export type Camera = ReturnType<typeof cameraOf>

// Narrow screens see a taller slice of the same width.
export const lensAt = (fov: number, aspect: number) => Math.tan(fov / 2) * Math.min(2.3, Math.max(1, 1.5 / aspect))
const WIDE = 1.15
// The world moves over for its words. On a narrow screen the words go underneath instead.
export const shiftAt = (shift: number, aspect: number): [number, number] =>
  aspect < WIDE ? [0, shift * 0.6] : [shift, 0]
