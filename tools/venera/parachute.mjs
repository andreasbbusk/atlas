import { TAU, around, at, sheet, tube } from './mesh.mjs'

// Part 1 of the model: it is let go halfway down.
const GORES = 32
const [TOP, RADIUS] = [11.2, 3.6]
const cloth = { paint: [0.8, 0.76, 0.68], rough: 0.9, metal: 0 }
const cord = { paint: [0.5, 0.48, 0.44], rough: 0.8, metal: 0 }

// Each gore bulges between its lines.
function canopy(u, v) {
  const t = v * 1.42 + 0.03
  const bulge = Math.abs(Math.sin(u * Math.PI * GORES)) ** 0.8
  return at(
    u * TAU,
    RADIUS * Math.sin(t) * (1 + 0.035 * bulge * v),
    TOP + RADIUS * 0.72 * Math.cos(t) * (1 + 0.02 * bulge),
  )
}
function weave(u, v, paint) {
  const orange = Math.floor((((u % 1) + 1) % 1) * GORES) % 4 === 0
  const seam = 0.72 + 0.28 * Math.min(1, Math.abs(Math.sin(u * Math.PI * GORES)) * 5)
  const hem = Math.abs(((v * 7) % 1) - 0.5) > 0.47 ? 0.8 : 1
  return (orange ? [0.62, 0.2, 0.07] : paint).map((c) => c * seam * hem)
}
export function parachute(collar) {
  const part = 1
  sheet(canopy, GORES * 8, 28, cloth, { part, tint: weave })
  around(GORES, (a) => tube([canopy(a / TAU, 1), at(a, 0.05, 4.2)], 0.008, cord, { part, round: 5 }))
  tube(
    [
      [0, 4.25, 0],
      [0, collar + 0.7, 0],
    ],
    0.016,
    cord,
    { part },
  )
  around(4, (a) => tube([[0, collar + 0.72, 0], at(a, 0.27, collar)], 0.008, cord, { part, round: 6 }))
}
