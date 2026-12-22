import { black, copper, dark, steel, skin, white } from './materials.mjs'
import { TAU, around, at, band, box, disc, lathe, tube } from './mesh.mjs'

// Above the hull: the disc it falls on, and the antenna.

export function brake() {
  // The wide disc it falls on once the parachute is gone.
  const top = [
    [0.3, 1.285],
    [0.7, 1.262],
    [1.0, 1.292],
    [1.045, 1.305],
  ]
  lathe(top, skin, { round: 168, smooth: 12 })
  lathe(
    [
      [1.045, 1.305],
      [1.052, 1.298],
      [1.045, 1.29],
      [1.0, 1.276],
      [0.7, 1.244],
      [0.34, 1.225],
    ],
    skin,
    { round: 168 },
  )
  const under = (a, r) => at(a, r, 1.225 + 0.05 * ((r - 0.34) / 0.66) - 0.004)
  around(12, (a) => {
    tube([under(a, 0.35), under(a, 0.99)], 0.011, steel, { round: 6 })
    for (let k = 0; k < 14; k++)
      for (const s of [-1, 1])
        disc(under(a + s * (0.03 / (0.38 + k * 0.045)), 0.38 + k * 0.045), [0, -1, 0], 0.0035, dark, { round: 5 })
    tube([at(a, 0.36, 1.06), under(a, 0.62)], 0.011, steel, { round: 8 })
  })
  around(12, (a) => {
    const height = (r) => 1.262 + 0.03 * ((r - 0.7) / 0.3) ** 2 + 0.004
    tube([at(a, 0.4, 1.283), at(a, 0.7, height(0.7)), at(a, 0.99, height(0.99) + 0.002)], 0.0055, steel, {
      along: 6,
      round: 5,
    })
  })
  lathe(
    [
      [0.335, 1.2],
      [0.37, 1.205],
      [0.37, 1.23],
    ],
    steel,
  )
}

export function antenna() {
  const [low, high] = [1.3, 1.76]
  lathe(
    [
      [0.318, low - 0.02],
      [0.318, high],
      [0.3, high + 0.01],
    ],
    black,
    { round: 96 },
  )
  around(18, (a) => box(at(a, 0.322, (low + high) / 2), [0.013, (high - low) / 2, 0.012], a, dark, { bevel: 0.003 }))
  around(18, (a) => box(at(a, 0.318, low + 0.07), [0.03, 0.055, 0.004], a, copper, { bevel: 0.002 }), 0.5)
  // Three metal bands wound together.
  const [starts, turns] = [4, 1.4]
  for (let k = 0; k < starts; k++)
    for (const [r, lift] of [
      [0.342, 0],
      [0.349, 0],
    ])
      band(
        (t) => [(-t * turns + k / starts) * TAU, low + 0.09 + t * (high - low - 0.11)],
        0.036,
        () => r,
        { ...steel, paint: [0.66, 0.65, 0.61], rough: 0.4, metal: 0.6 },
        { along: 170, lift },
      )
  around(72, (a, i) => disc(at(a, 0.3515, low + 0.1 + ((i * 7) % 11) * 0.03), at(a, 1, 0), 0.004, dark, { round: 6 }))
  // The collar the parachute was fixed to.
  lathe(
    [
      [0.3, 1.765],
      [0.325, 1.77],
      [0.325, 1.785],
      [0.285, 1.79],
      [0.285, 1.83],
    ],
    dark,
  )
  around(24, (a) => box(at(a, 0.3, 1.806), [0.012, 0.014, 0.016], a, steel, { bevel: 0.003 }))
  lathe(
    [
      [0.285, 1.83],
      [0.312, 1.836],
      [0.318, 1.87],
      [0.3, 1.905],
      [0.29, 1.91],
      [0.25, 1.912],
      [0.24, 1.86],
      [0, 1.85],
    ],
    white,
  )
  around(16, (a) => box(at(a, 0.283, 1.922), [0.03, 0.013, 0.012], a, steel, { bevel: 0.003 }))
}
