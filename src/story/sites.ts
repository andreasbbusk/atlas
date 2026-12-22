import type { Camera } from './camera.ts'
import { type Vec, Y, cross, dot, mix, rad, ramp, unit } from './math.ts'
import { type WorldName, sunFrom } from './orbits.ts'

// A patch of a world with its own axes: x to the right of z, y up. `scale` is how many of its
// units make one radius of the world, `base` its height where the radius is exactly one.
type Site = { x: Vec; y: Vec; z: Vec; scale: number; base: number }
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
  return { x: axis(0), z: axis(1), y: axis(2), scale, base }
}
// Jezero crater lies at 18.44° north. Its sunlight comes from where it does in the photographs, on
// a midsummer afternoon, when the Sun stands over latitude 25.2°: the tilt of Mars.
const LATITUDE = 18.44 * rad
export const MARS_SUN: Vec = [-0.803, 0.53, 0.272]
const tilt = 0.53 * Math.sin(LATITUDE) + 0.272 * Math.cos(LATITUDE)
export const marsPole = (sun: Vec) => mix(sun, Y, tilt, Math.sqrt(1 - tilt * tilt))
export const sites = {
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
export const worldOf = { venus: 'Venus', mars: 'Mars' } as const satisfies Record<Place, WorldName>

// The same camera in the axes of a patch of ground.
export function onGround(camera: Pick<Camera, 'eye' | 'right' | 'up' | 'forward'>, place: Place) {
  const s = sites[place]
  const turn = (v: Vec): Vec => [dot(v, s.x), dot(v, s.y), dot(v, s.z)]
  const [x, y, z] = turn(camera.eye)
  return {
    eye: [x * s.scale, (y - 1) * s.scale + s.base, z * s.scale] as Vec,
    right: turn(camera.right),
    up: turn(camera.up),
    forward: turn(camera.forward),
  }
}

// How much of the picture belongs to the ground: it takes over at a certain height.
const REACH: Record<Place, [number, number]> = { venus: [130, 460], mars: [700, 2600] }
export function coverOf(camera: Camera, place?: Place) {
  if (!place) return 0
  const [low, high] = REACH[place]
  const s = sites[place]
  // Only over the patch itself.
  if (dot(camera.eye, s.y) < 0) return 0
  const k = ramp(Math.log(high / (camera.height * s.scale)) / Math.log(high / low))
  return k * k * (3 - 2 * k)
}
