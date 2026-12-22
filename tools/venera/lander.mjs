import { black, cloth, dark, red, steel, titanium, white } from './materials.mjs'
import { TAU, add, around, at, band, box, disc, lathe, sheet, spline, tube } from './mesh.mjs'

// Venera 13, measured from photographs of the flight lander and of the full-size copy in Moscow.
// The camera of the film stands on the side at half a turn, so what tells most about it is there.
export const FRONT = Math.PI

function landingRing() {
  // Hollow, of thin metal, made to crush.
  const outside = [
    [0.55, 0.1],
    [0.6, 0.035],
    [0.7, 0],
    [0.79, 0.015],
    [0.852, 0.07],
    [0.87, 0.14],
  ]
  lathe(outside, titanium, { round: 144, smooth: 20 })
  lathe(
    [
      [0.87, 0.14],
      [0.883, 0.145],
      [0.883, 0.2],
      [0.87, 0.207],
      [0.6, 0.2],
      [0.55, 0.18],
      [0.55, 0.1],
    ],
    titanium,
    { round: 144 },
  )
  // Holes let the thick air out as it does.
  around(72, (a) => disc(at(a, 0.8845, 0.172), at(a, 1, 0), 0.0105, black, { round: 10 }))
  around(144, (a) => disc(at(a, 0.845, 0.2075), [0, 1, 0], 0.005, steel, { round: 6 }))
  // The crown of teeth keeps it from spinning on the way down.
  around(60, (a) => {
    const [left, right, tip] = [at(a - 0.028, 0.875, 0.21), at(a + 0.028, 0.875, 0.21), at(a, 0.925, 0.236)]
    for (const lift of [0, 0.004])
      sheet(
        (u, v) => add(add(add(left, add(right, left, -1), u * (1 - v)), add(tip, left, -1), v), [0, lift, 0]),
        1,
        1,
        steel,
      )
  })
}

const LOWER = [
  [0, 0.1],
  [0.22, 0.135],
  [0.4, 0.29],
  [0.488, 0.47],
  [0.5, 0.6],
]
const UPPER = [
  [0.5, 0.63],
  [0.487, 0.74],
  [0.445, 0.88],
  [0.39, 1.02],
  [0.352, 1.14],
  [0.335, 1.26],
]
const upper = spline(UPPER)
// How wide the hull is at a height.
export function hullAt(y) {
  let [low, high] = [0, 1]
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2
    if (upper(middle)[1] < y) low = middle
    else high = middle
  }
  return upper(low)[0]
}

function hull() {
  // Bare titanium below, turned blue and brown by heat. Quilted insulation above.
  const heat = (u, v, [r, g, b]) => {
    const k = 0.5 + 0.5 * Math.sin(u * 40 + 3 * Math.sin(v * 9 + u * 17))
    return [r * (0.8 + 0.35 * k), g * (0.78 + 0.25 * k), b * (0.95 - 0.2 * k)]
  }
  lathe(LOWER, titanium, { round: 144, smooth: 32, tint: heat })
  const quilt = (u, v, paint) => {
    const seam = Math.min(Math.abs(Math.sin(u * Math.PI * 14)) * 9, Math.abs(Math.sin(v * Math.PI * 4)) * 5, 1)
    return paint.map((c) => c * (0.62 + 0.38 * seam))
  }
  lathe(UPPER, cloth, { round: 168, smooth: 32, tint: quilt })
  // Where its halves are bolted together.
  lathe(
    [
      [0.49, 0.585],
      [0.528, 0.59],
      [0.528, 0.606],
      [0.51, 0.61],
      [0.51, 0.622],
      [0.528, 0.626],
      [0.528, 0.642],
      [0.485, 0.648],
    ],
    steel,
    { round: 144 },
  )
  around(48, (a) => tube([at(a, 0.519, 0.58), at(a, 0.519, 0.652)], 0.0055, dark, { round: 6 }))
}

function name() {
  const y = 0.735
  const size = 0.052
  sheet(
    (u, v) => {
      const height = 0.665 + 0.14 * v
      return at(FRONT - 0.72 + 1.44 * u, hullAt(height) + 0.004, height)
    },
    48,
    6,
    white,
  )
  const stroke = (points, along = 10) => band((t) => spline(points)(t), 0.021, hullAt, red, { along, lift: 0.0065 })
  const letter = (middle, points) => points.map(([x, up]) => [middle - (x * size) / hullAt(y), y + up * size])
  const c = Array.from({ length: 15 }, (_, i) => {
    const angle = 0.75 + (i / 14) * (TAU - 1.5)
    return [Math.cos(angle) * 0.74, Math.sin(angle)]
  })
  const step = 0.235
  for (const k of [-1.5, -0.5, 0.5]) stroke(letter(FRONT - k * step, c), 28)
  const last = FRONT - 1.5 * step
  stroke(
    letter(last, [
      [-0.55, -1.18],
      [-0.55, 0],
      [-0.55, 1.18],
    ]),
    3,
  )
  const loop = [
    [-0.6, 0.98],
    [0.1, 0.98],
    [0.55, 0.72],
    [0.6, 0.42],
    [0.45, 0.1],
    [0.1, -0.08],
    [-0.6, -0.08],
  ]
  stroke(letter(last, loop), 20)
}

function legs() {
  // Pairs of struts, wide apart at the ring and together at the hull.
  around(10, (a) => {
    for (const s of [-1, 1]) {
      const [foot, head] = [at(a + s * 0.25, 0.76, 0.2), at(a + s * 0.06, 0.478, 0.45)]
      tube([foot, head], 0.021, cloth, { round: 12 })
      tube(
        [
          foot,
          add(
            foot.map((v) => v * 0.86),
            head,
            0.14,
          ),
        ],
        0.027,
        steel,
        { round: 12 },
      )
      tube(
        [
          add(
            foot.map((v) => v * 0.1),
            head,
            0.9,
          ),
          head,
        ],
        0.027,
        steel,
        { round: 12 },
      )
      box(add(foot, [0, 0.012, 0]), [0.034, 0.014, 0.034], a + s * 0.25, dark)
    }
  })
}

export function lander() {
  landingRing()
  hull()
  name()
  legs()
}
