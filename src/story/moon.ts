import { mix } from './math.ts'
import { around } from './pose.ts'

// Beyond the Moon, looking back past it at the Earth. The numbers are how far the camera has yet to
// go, in radii of the Earth, outwards and along its orbit.
export const PASS = (out: number, along: number) => [-60 + along, 14, 61.35 + out, 0.42, 22, -3.2]
const vista = around('Earth', -60, 14, 61.35, 22, 0.42, -3.2)
// It is at its true distance and size, measured in radii of the Earth.
export const moon = {
  at: mix(mix(vista.eye, vista.forward, 1, 1.2), mix(vista.up, vista.right, 1, 0.12), 1, -0.29),
  radius: 0.2727,
}
