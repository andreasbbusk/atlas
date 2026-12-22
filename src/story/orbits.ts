import { type Vec, Y, mix, polar, unit } from './math.ts'

export const names = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'] as const
export type WorldName = (typeof names)[number]

// Distances are true, in astronomical units. Where each world is along its orbit is chosen.
export const orbits: Record<WorldName, { at: Vec; radius: number }> = {
  Mercury: { at: polar(255, 0, 0.387), radius: 1.631e-5 },
  Venus: { at: polar(74, 0, 0.723), radius: 4.045e-5 },
  Earth: { at: polar(150, 0, 1), radius: 4.26e-5 },
  Mars: { at: polar(48, 0, 1.524), radius: 2.266e-5 },
  Jupiter: { at: polar(312, 0, 5.203), radius: 4.779e-4 },
  Saturn: { at: polar(196, 0, 9.58), radius: 3.893e-4 },
  Uranus: { at: polar(68, 0, 19.19), radius: 1.709e-4 },
  Neptune: { at: polar(248, 0, 30.07), radius: 1.655e-4 },
}

// Towards the Sun, from a world.
export const sunFrom = (name: WorldName) => unit(mix(orbits[name].at, Y, -1, 0))
