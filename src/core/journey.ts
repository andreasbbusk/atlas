import { bodies } from './bodies.ts'

// Camera marks in viewport coordinates. Radius is measured in screen heights.
type Shot = {
  body: number
  title: string
  text: string
  x: number
  y: number
  radius: number
  phase: number
}

export const shots: Shot[] = [
  {
    body: 3,
    x: 0.5,
    y: 2.12,
    radius: 1.5,
    phase: -1.08,
    title: 'The Goldilocks Paradox',
    text: 'Earth orbits at just the right distance from the Sun for liquid water. So why do we find oceans where sunlight barely reaches?',
  },
  {
    body: 3,
    x: 0.28,
    y: 0.49,
    radius: 0.31,
    phase: 0.13,
    title: 'A narrow strip of light',
    text: 'From here the oceans look permanent. Move Earth closer to the Sun and more water turns to vapour. Move it farther away and ice spreads across the surface.',
  },
  {
    body: 0,
    x: 0.81,
    y: 0.54,
    radius: 0.43,
    phase: 0.1,
    title: 'The Sun',
    text: 'The sunlight on your skin left this star a little over eight minutes ago. In that time it crossed 150 million kilometres of space.',
  },
  {
    body: 0,
    x: 0.12,
    y: 0.86,
    radius: 0.59,
    phase: 0.4,
    title: 'Light spreads out',
    text: 'Follow a beam of sunlight out into space. At twice the distance, the same light spreads over four times the area. Each square metre gets a quarter of the energy.',
  },
  {
    body: 1,
    x: 0.71,
    y: 0.46,
    radius: 0.23,
    phase: -0.24,
    title: 'Mercury',
    text: 'Here the Sun looks three times wider than it does from Earth. At noon the ground can reach 430 °C. Yet the closest planet to the Sun holds water ice.',
  },
  {
    body: 1,
    x: 0.16,
    y: 0.22,
    radius: 0.54,
    phase: -0.63,
    title: 'Where noon never comes',
    text: 'At the poles the Sun skims the horizon. A crater rim can keep the ground below in permanent shadow. Ice survives just beyond the reach of daylight.',
  },
  {
    body: 2,
    x: 0.28,
    y: 0.54,
    radius: 0.35,
    phase: 0.21,
    title: 'Venus',
    text: 'Venus receives less sunlight than Mercury, yet its surface is hotter. To understand why, we have to look beneath the clouds.',
  },
  {
    body: 2,
    x: 0.99,
    y: 0.72,
    radius: 0.62,
    phase: -0.19,
    title: 'Heat held captive',
    text: 'A thick atmosphere of carbon dioxide slows the escape of heat. Even at midnight, the rocks are hot enough to melt lead.',
  },
  {
    body: 3,
    x: 0.71,
    y: 0.49,
    radius: 0.36,
    phase: 0.08,
    title: 'Earth',
    text: 'A gentler version of the same effect keeps our oceans open. Without greenhouse gases, Earth’s average surface temperature would be well below freezing.',
  },
  {
    body: 3,
    x: 0.08,
    y: 0.86,
    radius: 0.68,
    phase: -0.28,
    title: 'The habitable zone',
    text: 'There is a range of orbits where a rocky planet with the right atmosphere could keep liquid water on its surface. Our next stop lies near its outer edge.',
  },
  {
    body: 4,
    x: 0.29,
    y: 0.48,
    radius: 0.28,
    phase: -0.13,
    title: 'Mars',
    text: 'A river once emptied into a lake in Jezero Crater. From orbit you can still see the fan of sediment it left behind.',
  },
  {
    body: 4,
    x: 0.89,
    y: 0.23,
    radius: 0.51,
    phase: 0.28,
    title: 'What happened to the lake?',
    text: 'Over billions of years Mars lost much of its air. Today the pressure is so low that water exposed on the surface quickly boils away or freezes.',
  },
  {
    body: 5,
    x: 0.76,
    y: 0.51,
    radius: 0.42,
    phase: 0.22,
    title: 'Jupiter',
    text: 'Beyond the asteroid belt, sunlight has dwindled to a fraction of what reaches Earth. Look past the storms to a small, bright moon called Europa.',
  },
  {
    body: 5,
    x: -0.055,
    y: 0.46,
    radius: 0.57,
    phase: -0.12,
    title: 'Europa',
    text: 'As Europa moves around Jupiter, gravity stretches and relaxes the moon. That repeated flexing generates heat. Beneath the ice, an ocean likely spans the globe.',
  },
  {
    body: 6,
    x: 0.27,
    y: 0.5,
    radius: 0.165,
    phase: 0.21,
    title: 'Saturn',
    text: 'A small moon called Enceladus feeds one of Saturn’s outer rings. Each time it passes, it leaves a trail of ice grains behind.',
  },
  {
    body: 6,
    x: 1.07,
    y: 0.59,
    radius: 0.32,
    phase: -0.1,
    title: 'Enceladus',
    text: 'The Cassini spacecraft flew through plumes erupting from Enceladus. In the spray it found salts and organic molecules, samples of a sea hidden under ice.',
  },
  {
    body: 7,
    x: 0.73,
    y: 0.45,
    radius: 0.3,
    phase: -0.32,
    title: 'Uranus',
    text: 'Uranus travels almost on its side. At the height of summer, one pole points towards the Sun while the other faces deep space.',
  },
  {
    body: 7,
    x: 0.05,
    y: 0.74,
    radius: 0.6,
    phase: 0.28,
    title: 'Forty‑two years of night',
    text: 'A child born at polar sunset could reach middle age before sunrise. When the Sun finally returns, it stays above the horizon for another 42 years.',
  },
  {
    body: 8,
    x: 0.26,
    y: 0.53,
    radius: 0.32,
    phase: 0.05,
    title: 'Neptune',
    text: 'At the last planet, sunlight is about 900 times weaker than at home. Yet Neptune sends more energy into space than it receives from the Sun.',
  },
  {
    body: 8,
    x: 0.74,
    y: 0.39,
    radius: 0.13,
    phase: -0.48,
    title: 'Warmth from within',
    text: 'From here the Sun looks like a brilliant point. A world can still have heat of its own. On the way home, think of Europa flexing with every orbit.',
  },
  {
    body: 3,
    x: 0.5,
    y: 0.29,
    radius: 0.157,
    phase: 0.23,
    title: 'Back to blue',
    text: 'The habitable zone tells us where an ocean might lie open to the sky. Under a roof of ice, an ocean can survive far beyond it.',
  },
]
export const end = shots.length - 1
export const slug = (i: number) =>
  i === 0
    ? 'start'
    : i === 1
      ? 'prologue'
      : i === end
        ? 'home'
        : bodies[shots[i]!.body]!.name.toLowerCase() + (i % 2 ? '-story' : '')

function smooth(t: number) {
  t = Math.max(0, Math.min(1, t))
  return t * t * (3 - 2 * t)
}

export function flight(position: number) {
  const i = Math.floor(position)
  const a = shots[i]!
  const b = shots[i + 1] ?? a
  const t = (position - i - 0.29) / 0.42
  const u = smooth(t)
  if (a.body === b.body) {
    // Interpolate the horizon separately so Earth stays in frame during the pullback.
    const radius = a.radius * (b.radius / a.radius) ** u
    const bank = (b.x > a.x ? -0.12 : 0.12) * Math.sin(Math.PI * u)
    return [
      {
        body: a.body,
        x: a.x + (b.x - a.x) * u,
        y:
          i === 0
            ? radius + (a.y - a.radius) * (1 - u) + (b.y - b.radius) * u
            : a.y + (b.y - a.y) * u + bank,
        radius,
        phase: a.phase + (b.phase - a.phase) * u,
      },
    ]
  }
  // Pass the near limb before the distant world grows out of the flight path.
  const side = a.x < 0.5 ? -1 : 1
  const leave = smooth(t / 0.9)
  const arrive = smooth((t - 0.13) / 0.87)
  const originX = 0.5 - side * 0.095
  const originY = a.y > 0.5 ? 0.38 : 0.62
  return [
    {
      body: a.body,
      x: a.x + side * leave * 0.74,
      y: a.y + (a.y - originY) * leave,
      radius: a.radius * (1 + 0.18 * leave),
      phase: a.phase - 0.32 * leave,
    },
    {
      body: b.body,
      x: originX + (b.x - originX) * arrive,
      y: originY + (b.y - originY) * arrive,
      radius: (b.radius * arrive) / (2 - arrive),
      phase: b.phase - 0.46 * (1 - arrive),
    },
  ]
}

// The moons come into view beyond the retreating limb, then leave with their parent.
export function moonAt(position: number) {
  const europa = position < 14
  const t = position - (europa ? 13 : 15)
  const approach = smooth((t + 0.43) / 0.28)
  const exit = smooth((t - 0.26) / 0.26)
  const side = europa ? -1 : 1
  const size = (europa ? 0.126 : 0.09) * approach * (1 - exit)
  return [
    europa ? 0.435 : 0.525,
    0.5 + side * (0.4 * (1 - approach) + 0.48 * exit),
    size,
    0.34,
  ]
}
