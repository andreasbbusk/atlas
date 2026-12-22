import type { Rig } from './camera.ts'
import { type Vec, curve, polar, rad } from './math.ts'
import type { WorldName } from './orbits.ts'
import { curiousOn, roverOn } from './rover.ts'
import { cameraAt, effectAt, groundAt, shotAt, shots, since, startOf, starts } from './timeline.ts'
import { fallAt } from './venera.ts'
import type { World } from './worlds.ts'

// What stands where, at a second of the story.

// Names for what is on the ground, in the units of the place, while the lake is there.
export const signs = [
  { name: 'River', at: [7, -1, 2] as Vec, from: startOf('mars') + 45.6, to: startOf('mars') + 55 },
  { name: 'Lake', at: [38, -2, -12] as Vec, from: startOf('mars') + 45.6, to: startOf('mars') + 55 },
]

// Everything the renderer needs to know about a moment of the story.
export function frameAt(time: number, rig?: Rig) {
  const i = shotAt(time)
  const shot = shots[i]!
  const chart = effectAt('chart', time)
  // From Saturn the story looks for one point. Its neighbours stand back.
  const others = shot.id === 'saturn' && chart < 0.5 ? 2 * chart : 1
  return {
    world: shot as World,
    camera: cameraAt(time, i, rig),
    next: [shots[i + 1], shots[i - 1]].filter((s) => s !== undefined) as World[],
    time,
    // Tied to the story, so each landmark is in place for its line.
    spun: (shot.spin ?? 0) * (time - starts[i]!),
    chart,
    zone: effectAt('zone', time),
    age: effectAt('age', time),
    glow: { Venus: 0.8 * others, Earth: 0.9, Mars: 0.7 * others, Saturn: 0.7 } as Partial<Record<WorldName, number>>,
  }
}

// The lake at its fullest stood level with the crater's outlet, 37 metres below the rock.
export const lakeAt = (time: number) => -2.55 + 2.18 * effectAt('lake', time)

// Venera 13 falls just ahead of the camera, and stands where it landed.
export function probeAt(time: number) {
  const t = since('venus', time)
  return {
    at: fallAt(t),
    // How far the parachute has drifted off since it let go.
    loose: Math.max(0, t - 49.45),
    // Droplets of acid rushing past, and the dust it throws up when it lands.
    mist: curve(
      [
        [42, 0],
        [44.5, 1],
        [54, 0.8],
        [60, 0],
      ],
      t,
    ),
    dust: t < 61.9 ? 0 : t - 61.9 + 0.001,
    flash: flashAt(t),
  }
}
// Lightning in the clouds: when, and which way. Each stroke flickers and dies away.
const strokes = [
  [41.6, -46, 90],
  [46.2, 24, 70],
  [53.4, 50, 90],
  [58.2, -34, 110],
  [66.4, 20, 150],
  [79.6, -58, 120],
  [86.4, -28, 100],
  [93, 12, 130],
] as const
function flashAt(t: number) {
  const now = strokes.findLast(([at]) => t >= at)
  if (!now || t - now[0] > 1.8) return [0, 0, 0, 0]
  const age = t - now[0]
  // Haze this deep smears each flicker out.
  const light = [0, 0.22, 0.5].reduce(
    (sum, at, k) => sum + (age < at ? 0 : (1 - Math.exp((at - age) * 28)) * Math.exp((at - age) * 5) * (0.8 - k * 0.2)),
    0,
  )
  // Measured from the way the camera looks at that moment.
  const { eye, forward } = groundAt(startOf('venus') + t)
  const az = Math.atan2(forward[0], forward[2]) / rad + now[1]
  const [x, , z] = polar(az, 0, now[2])
  return [eye[0] + x, 50, eye[2] + z, light]
}

export const roverAt = (time: number) => roverOn(since('mars', time))
export const curious = (time: number) => curiousOn(since('mars', time))
