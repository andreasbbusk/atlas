import type { Track } from '../math.ts'
import type { Move } from '../moves.ts'
import type { World } from '../worlds.ts'

export type Effect =
  | 'lake' // Water back in Jezero crater.
  | 'chart' // The orbits, drawn as lines.
  | 'zone' // The Goldilocks zone, lit.
  | 'age' // How far the zone has moved out as the Sun grew brighter.
  | 'shake' // How hard the camera is thrown about, in radians.

// What the viewer does. The story waits at this second for a press, and then plays on by itself.
// `say` is the only instruction given.
// Some of them the viewer aims.
export type Act = { at: number; say: string; aims?: 'camera' | 'laser' }

export type Shot = World & {
  id: 'earth' | 'venus' | 'mars' | 'saturn' | 'home'
  dur: number
  title: string
  // The world's name stands over its first line.
  card?: boolean
  moves: Move[]
  lines: [from: number, to: number, text: string][]
  fx?: Partial<Record<Effect, Track>>
  acts?: Act[]
}
