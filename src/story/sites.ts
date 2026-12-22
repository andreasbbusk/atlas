import type { Camera } from './camera.ts'
import { type Vec, Y, cross, dot, mix, polar, rad, ramp, unit } from './math.ts'
import { type WorldName, sunFrom } from './orbits.ts'

// A patch of a world with its own axes: x to the right of z, y up. `scale` is how many of its
// units make one radius of the world, `at` where it lies, `base` its height there.
type Site = { x: Vec; y: Vec; z: Vec; at: Vec; scale: number; base: number }
// Turn the patch until its Sun stands where the world's Sun is.
function site(sun: Vec, sunHere: Vec, northHere: Vec, scale: number, base: number): Site {
  const triad = (a: Vec, b: Vec) => {
    const n = unit(cross(a, b))
    return [a, n, cross(a, n)] as const
  }
  // Here x is east and z north, a left-handed pair. Swap them to turn by a true rotation.
  const swap = ([x, y, z]: Vec): Vec => [x, z, y]
  const [there, here] = [triad(sun, Y), triad(unit(swap(sunHere)), unit(swap(northHere)))]
  const axis = (k: number) => there.reduce<Vec>((sum, v, i) => mix(sum, v, 1, here[i]![k]!), [0, 0, 0])
  return { x: axis(0), z: axis(1), y: axis(2), at: axis(2), scale, base }
}
// Jezero crater lies at 18.44° north. Its sunlight comes from where it does in the photographs, on
// a midsummer afternoon, when the Sun stands over latitude 25.2°: the tilt of Mars.
const LATITUDE = 18.44 * rad
export const MARS_SUN: Vec = [-0.803, 0.53, 0.272]
const tilt = 0.53 * Math.sin(LATITUDE) + 0.272 * Math.cos(LATITUDE)
export const marsPole = (sun: Vec) => mix(sun, Y, tilt, Math.sqrt(1 - tilt * tilt))
// Among the ice of Saturn's rings, out to the side of the Sun, where the B ring is thickest. x points away from
// the planet.
export const saturnPole = unit([0.399, 0.893, 0.207])
function ring(): Site {
  const [a, , b] = sunFrom('Saturn')
  const side = polar(Math.atan2(a, b) / rad - 100, 0)
  const x = unit(mix(side, saturnPole, 1, -dot(side, saturnPole)))
  return { x, y: saturnPole, z: cross(saturnPole, x), at: mix(x, x, 1.75, 0), scale: 20000, base: 0 }
}
export const sites = {
  rings: ring(),
  // Units of a kilometre up high. Down on the ground they read as metres.
  venus: site(sunFrom('Venus'), [0.33, 0.3, 0.89], [-0.91, 0.35, 0.2195], 6052, 0),
  // Units of 100 metres. The origin is the rock the rover found.
  mars: site(
    sunFrom('Mars'),
    MARS_SUN,
    mix([0, Math.sin(LATITUDE), Math.cos(LATITUDE)], MARS_SUN, 1, -tilt),
    33895,
    -5,
  ),
}
export type Place = keyof typeof sites

// The world each patch lies on.
export const worldOf = { rings: 'Saturn', venus: 'Venus', mars: 'Mars' } as const satisfies Record<Place, WorldName>

// The same camera in the axes of a patch of ground.
export function onGround(camera: Pick<Camera, 'eye' | 'right' | 'up' | 'forward'>, place: Place) {
  const s = sites[place]
  const turn = (v: Vec): Vec => [dot(v, s.x), dot(v, s.y), dot(v, s.z)]
  const [x, y, z] = turn(mix(camera.eye, s.at, 1, -1))
  return {
    eye: [x * s.scale, y * s.scale + s.base, z * s.scale] as Vec,
    right: turn(camera.right),
    up: turn(camera.up),
    forward: turn(camera.forward),
  }
}

// How much of the picture belongs to the ground: it takes over at a certain height.
const REACH: Record<Place, [number, number]> = { venus: [130, 460], mars: [700, 2600], rings: [160, 900] }
export function coverOf(camera: Camera, place?: Place) {
  if (!place) return 0
  const [low, high] = REACH[place]
  const s = sites[place]
  const ice = place === 'rings'
  // Only over the patch itself.
  if (!ice && dot(camera.eye, s.y) < 0) return 0
  const height = ice ? Math.hypot(...mix(camera.eye, s.at, 1, -1)) : camera.height
  const k = ramp(Math.log(high / (height * s.scale)) / Math.log(high / low))
  // The planet and the rest of its rings are drawn from space, behind the ice.
  return k * k * (3 - 2 * k) * (ice ? 0.999 : 1)
}
