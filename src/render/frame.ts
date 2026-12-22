import type { Camera } from '../story/camera.ts'
import type { WorldName } from '../story/orbits.ts'
import type { World } from '../story/worlds.ts'

// Everything the renderer needs to know to draw a moment.
export type Frame = {
  // The world in view, the camera beside it, and worlds to fetch ahead.
  world: World
  camera: Camera
  next: World[]
  // The second of the story whose machines, water and lightning are shown.
  time: number
  // How far this world has turned, in turns.
  spun: number
  // Seconds of wall clock, so clouds keep drifting while the story waits.
  elapsed: number
  chart: number
  zone: number
  age: number
  // How brightly each world shines as a point of light.
  glow: Partial<Record<WorldName, number>>
  // A distance from the Sun the viewer points at, how clearly to show it, and what water does there.
  touch?: [number, number, number]
  // How far the viewer has turned the rover's head, and where on the rock the laser aims.
  glance?: number
  aim?: [number, number]
}

// The camera as every scene shader takes it: `Camera` in lib/camera.wgsl.
export type Sight = { eye: number[]; right: number[]; up: number[]; forward: number[]; lens: number[] }
export const NONE = [0, 0, 0, 0]
export const BLIND: Sight = { eye: NONE, right: NONE, up: NONE, forward: NONE, lens: [1, 1] }
