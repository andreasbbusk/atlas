import { FRONT, hullAt } from './lander.mjs'
import { black, cloth, copper, dark, glass, red, steel, titanium, white } from './materials.mjs'
import { TAU, add, around, at, box, disc, tube } from './mesh.mjs'

// A pipe wrapped in tape.
const wrapped = (points, r, turns) =>
  tube(points, (t) => r * (1 + 0.05 * Math.abs(Math.sin(t * turns * Math.PI)) ** 0.4), cloth, {
    along: turns * 6,
    round: 20,
  })

// What it carried, on the hull and round the ring.

// Two cameras look out through quartz windows, high on opposite sides.
function camera(a) {
  const root = at(a, hullAt(1.05) - 0.03, 1.02)
  const way = [Math.cos(a) * 0.8, 0.6, Math.sin(a) * 0.8]
  const along = (k) => add(root, way, k)
  tube([root, along(0.13)], 0.088, cloth, { round: 28 })
  tube([along(0.12), along(0.15)], 0.097, steel, { round: 28 })
  tube([along(0.15), along(0.215)], 0.062, dark, { round: 28 })
  tube([along(0.21), along(0.225)], 0.07, steel, { round: 28 })
  disc(along(0.2262), way, 0.052, glass, { round: 28 })
}
// The light meter: a drum with holes in it.
function photometer(a) {
  const r = hullAt(1.1) + 0.045
  tube([at(a, r, 0.985), at(a, r, 1.2)], 0.072, { ...steel, rough: 0.34, crease: 0.15 }, { round: 32 })
  tube([at(a, r, 0.95), at(a, r, 0.985)], 0.05, steel, { round: 32 })
  for (const s of [-0.12, 0, 0.12])
    disc(add(at(a + s, r + 0.0725 - Math.abs(s) * 0.06, 1.09), [0, 0, 0]), at(a + s * 4.2, 1, 0), 0.008, black, {
      round: 8,
    })
}
// Pipes that carried cold in before the fall. They pass the disc and end in two valves above it.
function pipes(a) {
  for (const s of [-1, 1]) {
    const b = a + s * 0.075
    wrapped([at(b, 0.45, 0.8), at(b, 0.56, 0.83), at(b, 0.68, 0.94), at(b, 0.735, 1.1), at(b, 0.735, 1.24)], 0.043, 13)
    tube([at(b, 0.735, 1.25), at(b, 0.735, 1.35)], 0.034, steel, { round: 18 })
    tube([at(b, 0.735, 1.35), at(b, 0.735, 1.5)], 0.041, dark, { round: 18 })
    tube([at(b, 0.735, 1.5), at(b, 0.735, 1.58)], 0.033, steel, { round: 18 })
    tube([at(b, 0.735, 1.58), at(b, 0.735, 1.6)], 0.052, steel, { round: 18 })
    around(8, (c) => disc(add(at(b, 0.735, 1.6015), at(c, 0.04, 0)), [0, 1, 0], 0.005, dark, { round: 6 }))
  }
}
// The drill that brought soil inside, and the vacuum tank that sucked it in.
function drill(a) {
  tube([at(a - 0.3, 0.72, 0.3), at(a - 0.18, 0.79, 0.29), at(a, 0.8, 0.29), at(a + 0.1, 0.76, 0.3)], 0.07, titanium, {
    along: 18,
    round: 22,
  })
  for (const s of [-0.035, 0.035]) tube([at(a + s, 0.66, 0.2), at(a + s, 0.66, 0.86)], 0.0125, steel, { round: 10 })
  tube([at(a, 0.67, 0.36), at(a, 0.67, 0.6)], 0.036, dark, { round: 18 })
  tube([at(a, 0.67, 0.6), at(a, 0.67, 0.66)], 0.026, copper, { round: 16 })
  for (const y of [0.34, 0.5, 0.68, 0.84]) box(at(a, 0.66, y), [0.05, 0.012, 0.03], a, steel, { bevel: 0.003 })
  for (const [s, r] of [
    [-0.05, 0.5],
    [0.02, 0.47],
    [0.07, 0.49],
  ])
    tube(
      [at(a + s, 0.67, 0.84), at(a + s * 1.8, 0.64, 0.95), at(a + s * 1.4, 0.56, 0.9), at(a + s, r, 0.72)],
      0.0075,
      steel,
      { along: 14, round: 7 },
    )
}
// A loop that listened for lightning.
function listener(a) {
  const middle = at(a, 0.8, 0.42)
  const side = [-Math.sin(a), 0, Math.cos(a)]
  const loop = Array.from({ length: 33 }, (_, i) => {
    const t = (i / 32) * TAU
    return add(add(middle, side, 0.13 * Math.cos(t)), [0, 1, 0], 0.13 * Math.sin(t))
  })
  tube(loop, 0.0105, copper, { along: 64, round: 10 })
  tube([at(a, 0.8, 0.2), at(a, 0.8, 0.3)], 0.014, steel)
}
// A plate of known colours, to set the colours of the pictures by.
function chart(a) {
  box(at(a, 0.835, 0.3), [0.045, 0.1, 0.004], a, white, { bevel: 0.002 })
  const colours = [
    [0.03, 0.03, 0.03],
    [0.2, 0.2, 0.2],
    [0.05, 0.12, 0.4],
    [0.05, 0.3, 0.1],
    [0.55, 0.05, 0.03],
    [0.65, 0.5, 0.06],
  ]
  colours.forEach((paint, k) => {
    for (const s of [-1, 1])
      box(
        add(at(a, 0.835, 0.225 + k * 0.03), at(a, 0.005 * s, 0)),
        [0.036, 0.0135, 0.0015],
        a,
        { ...white, paint },
        { bevel: 0.001 },
      )
  })
}
function boxes() {
  const set = [
    [0.52, white, 0.05, 0.05, 0.04],
    [0.95, dark, 0.07, 0.03, 0.05],
    [2.05, red, 0.05, 0.035, 0.045],
    [2.42, dark, 0.075, 0.03, 0.045],
    [3.35, white, 0.045, 0.055, 0.035],
    [3.62, titanium, 0.06, 0.03, 0.05],
    [5.1, dark, 0.07, 0.04, 0.05],
    [5.7, white, 0.05, 0.05, 0.04],
  ]
  for (const [a, material, w, h, d] of set) {
    box(at(a, 0.785, 0.206 + h), [w, h, d], a, material)
    for (const s of [-1, 1])
      tube([at(a + (s * w) / 0.86, 0.835, 0.205), at(a + (s * w) / 0.86, 0.835, 0.222)], 0.006, steel, { round: 6 })
    // Each on its own cable, up to the hull.
    tube(
      [at(a, 0.75, 0.21 + h * 1.6), at(a + 0.05, 0.64, 0.35 + h), at(a + 0.1, 0.56, 0.45), at(a + 0.08, 0.5, 0.6)],
      0.0065,
      a % 0.2 > 0.1 ? black : copper,
      { along: 12, round: 6 },
    )
  }
}
// Two gas tanks, side by side.
function tanks(a) {
  for (const y of [0.245, 0.33]) {
    const side = [-Math.sin(a), 0, Math.cos(a)]
    const middle = at(a, 0.79, y)
    tube([add(middle, side, -0.085), add(middle, side, 0.085)], 0.038, white, { round: 20 })
    for (const s of [-1, 1])
      tube([add(middle, side, s * 0.05), add(middle, side, s * 0.064)], 0.041, steel, { round: 20 })
  }
}

// It drops a ladder of an arm on the ground, to feel how hard it is. The shader folds this part out.
export const ARM = { angle: FRONT + 0.62, r: 0.86, y: 0.235 }
function arm() {
  const { angle: a, r, y } = ARM
  const side = [-Math.sin(a), 0, Math.cos(a)]
  const rail = (s, k, out = 0) => add(at(a, r + out, y + k), side, s)
  const part = 2
  const pole = { ...white, rough: 0.42 }
  for (const s of [-1, 1]) {
    tube([rail(s * 0.06, 0), rail(s * 0.06, 0.4), rail(s * 0.045, 0.62)], 0.0095, pole, { along: 8, part })
    box(at(a, r - 0.02, y - 0.012), [0.075, 0.018, 0.03], a, steel)
  }
  for (const k of [0.04, 0.13, 0.22, 0.31, 0.4, 0.5]) tube([rail(-0.06, k), rail(0.06, k)], 0.0075, pole, { part })
  tube([rail(-0.05, 0.45), rail(0.05, 0.45)], 0.03, steel, { round: 16, part })
  tube([rail(-0.055, 0.62), rail(0.055, 0.62)], 0.018, steel, { round: 14, part })
  tube([rail(0, 0.56), rail(0, 0.56, 0.05)], 0.05, { ...titanium, crease: 0 }, { round: 24, part })
  tube([rail(0, 0.62), rail(0, 0.7)], 0.012, dark, { part })
}

export function instruments() {
  camera(FRONT - 0.45)
  camera(FRONT - 0.45 + Math.PI)
  photometer(FRONT + 0.1)
  photometer(FRONT + 2.3)
  pipes(FRONT + 0.88)
  drill(FRONT + 1.35)
  listener(FRONT - 0.95)
  chart(FRONT - 0.35)
  chart(FRONT + 2.6)
  tanks(FRONT + 0.2)
  boxes()
  arm()
}
