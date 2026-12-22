import { type Vec, cross, dot, mix, unit } from './math.ts'
import { type WorldName, sunFrom } from './orbits.ts'
import { type Place, sites, marsPole, saturnPole } from './sites.ts'

const jezeroLon = 0.5 + 77.4508 / 360
const lonOf = (axis: Vec, at: Vec) => {
  const face = unit(mix([0, 0, 1], axis, 1, -axis[2]))
  return Math.atan2(dot(at, cross(axis, face)), dot(at, face)) / (2 * Math.PI)
}
const marsAxis = marsPole(sunFrom('Mars'))
// `axis` is the north pole, `lon` the map longitude (in turns) facing azimuth zero, `spin` turns per second.
export type World = { name: WorldName; axis: Vec; lon: number; spin?: number; ground?: Place }
const world = (name: WorldName, axis: Vec, lon: number, more: Partial<World> = {}): World => ({
  name,
  axis: unit(axis),
  lon,
  ...more,
})
export const worlds: Record<WorldName, World> = {
  Mercury: world('Mercury', [0, 1, 0.01], 0.3, { spin: 0.0006 }),
  Venus: world('Venus', [0.045, 0.999, 0], 0.4, { ground: 'venus' }),
  Earth: world('Earth', [0.1736, 0.9175, -0.358], 0.62, { spin: 0.0006 }),
  Mars: world('Mars', marsAxis, jezeroLon - lonOf(marsAxis, sites.mars.y), { ground: 'mars' }),
  Jupiter: world('Jupiter', [0.05, 1, 0.02], 0.1, { spin: 0.0016 }),
  Saturn: world('Saturn', saturnPole, 0.741, { spin: 0.0016, ground: 'rings' }),
  Uranus: world('Uranus', [0.98, -0.13, 0.15], 0, { spin: 0.001 }),
  Neptune: world('Neptune', [0.424, 0.88, 0.212], 0, { spin: 0.001 }),
}
