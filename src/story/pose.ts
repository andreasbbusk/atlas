import { type Vec, Y, cross, mix, polar, rad, unit } from './math.ts'
import { type WorldName, orbits } from './orbits.ts'
import { type Place, sites, worldOf } from './sites.ts'

// Where the camera is, measured from the middle of a world in radii of that world, and what it
// looks at. The next move turns about the same spot.
export type Pose = {
  world: WorldName
  eye: Vec
  right: Vec
  up: Vec
  forward: Vec
  target: Vec
  fov: number
  shift: number
}

export function pose(
  world: WorldName,
  eye: Vec,
  look: Vec,
  target: Vec,
  fov: number,
  shift: number,
  top: Vec = Y,
): Pose {
  const forward = unit(look)
  const right = unit(cross(forward, top))
  return { world, eye, right, up: cross(right, forward), forward, target, fov, shift }
}
// Around a world: azimuth is counted from the side the Sun lights.
export const around = (name: WorldName, az: number, el: number, r: number, fov = 34, shift = 0, pitch = 0): Pose => {
  const [x, , z] = orbits[name].at
  const from = Math.atan2(-x, -z) / rad + az
  return pose(name, polar(from, el, r), polar(from + 180, -el + pitch), [0, 0, 0], fov, shift)
}
// Out in the open: a place among the orbits, looking at another.
export const among = (name: WorldName, eye: Vec, look: Vec, fov: number, shift: number): Pose => {
  const { at, radius } = orbits[name]
  const from = (v: Vec) => mix(v, at, 1 / radius, -1 / radius)
  return pose(name, from(eye), mix(look, eye, 1, -1), from(look), fov, shift)
}
// Look at a spot on the ground from a distance, always centred. `rise` tips the view up, which
// leaves sky for the words and keeps the subject below them.
export const facing = (place: Place, spot: Vec, az: number, el: number, away: number, rise = 0, fov = 46): Pose => {
  const s = sites[place]
  const out = ([a, b, c]: Vec) => mix(mix(s.x, s.y, a, b), s.z, 1, c)
  const here = ([a, b, c]: Vec) => mix(out([a, b - s.base, c]), s.at, 1 / s.scale, 1)
  // At the centre of the picture `up` is the patch's own up, so its horizon is level.
  return pose(
    worldOf[place],
    here(mix(spot, polar(az, el, away), 1, 1)),
    out(polar(az + 180, rise - el)),
    here(spot),
    fov,
    0,
    s.y,
  )
}

// The same pose measured from another world.
export function from(world: WorldName, p: Pose): Pose {
  if (p.world === world) return p
  const [a, b] = [orbits[p.world], orbits[world]]
  const here = (v: Vec) => mix(mix(v, a.at, a.radius, 1), b.at, 1 / b.radius, -1 / b.radius)
  return { ...p, world, eye: here(p.eye), target: here(p.target) }
}
