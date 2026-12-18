import { bodies } from './bodies.ts'

// The aspect ratio the camera marks were composed at.
export const DESIGN_ASPECT = 1.55
// Scroll distance of one passage, in CSS pixels.
export const STEP = 1150

// Camera marks in viewport coordinates. Radius is measured in screen heights.
type Shot = {
  moon?: number
  // Texture longitude in turns and camera pitch in radians.
  look: [number, number]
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
    look: [0.735, 0.14],
    x: 0.5,
    y: 1.76,
    radius: 1.14,
    phase: -1.08,
    title: 'The Goldilocks Paradox',
    text: 'Earth orbits at just the right distance from the Sun for liquid water. So why do we find oceans where sunlight barely reaches?',
  },
  {
    body: 3,
    look: [0.664, 0.14],
    x: 0.184,
    y: 0.59,
    radius: 0.485,
    phase: -0.91,
    title: 'A narrow strip of light',
    text: 'From here the oceans look permanent. How much would change if Earth drifted just a little farther from the Sun?',
  },
  {
    body: 0,
    look: [0.593, 0.14],
    x: 0.81,
    y: 0.54,
    radius: 0.43,
    phase: 0.1,
    title: 'The Sun',
    text: 'The sunlight on your skin left this star a little over eight minutes ago. In that time it crossed 150 million kilometres of space.',
  },
  {
    body: 0,
    look: [0.522, 0.14],
    x: 0.12,
    y: 0.86,
    radius: 0.59,
    phase: 0.4,
    title: 'Light spreads out',
    text: 'Follow a beam of sunlight out into space. At twice the distance, the same light spreads over four times the area. Each square metre gets a quarter of the energy.',
  },
  {
    body: 1,
    look: [0.45, 0.14],
    x: 0.71,
    y: 0.46,
    radius: 0.23,
    phase: -0.24,
    title: 'Mercury',
    text: 'Here the Sun looks three times wider than it does from Earth. At noon the ground can reach 430 °C. Yet the closest planet to the Sun holds water ice.',
  },
  {
    body: 1,
    look: [0.37, -1.23],
    x: 0.226,
    y: 0.52,
    radius: 0.48,
    phase: -0.12,
    title: 'Where noon never comes',
    text: 'At the poles the Sun skims the horizon. A crater rim can keep the ground below in permanent shadow. Ice survives just beyond the reach of daylight.',
  },
  {
    body: 2,
    look: [0.309, 0.14],
    x: 0.19,
    y: 0.55,
    radius: 0.47,
    phase: 0.21,
    title: 'Venus',
    text: 'From orbit, Venus gives almost nothing away. A blanket of clouds hides every mountain and every crater.',
  },
  {
    body: 2,
    look: [0.238, 0.14],
    x: 0.99,
    y: 0.72,
    radius: 0.62,
    phase: -0.19,
    title: 'Heat held captive',
    text: 'A thick atmosphere of carbon dioxide slows the escape of heat. Even at midnight, the rocks are hot enough to melt lead.',
  },
  {
    body: 3,
    look: [0.644, -0.61],
    x: 0.795,
    y: 0.52,
    radius: 0.47,
    phase: -1.48,
    title: 'After sunset',
    text: 'Long after the last sunlight leaves the ocean, Earth is still giving off heat. Greenhouse gases absorb some of it and radiate it back towards us.',
  },
  {
    body: 3,
    look: [0.68, 0.02],
    x: 0.08,
    y: 0.86,
    radius: 0.68,
    phase: -0.28,
    title: 'The habitable zone',
    text: 'There is a range of orbits where a rocky planet with the right atmosphere could keep liquid water on its surface. Our next stop lies near its outer edge.',
  },
  {
    body: 4,
    look: [0.68, -0.55],
    x: 0.25,
    y: 0.54,
    radius: 0.46,
    phase: 0.14,
    title: 'Mars',
    text: 'A river once emptied into a lake in Jezero Crater. Its delta is still there. How much of the rest of Mars lay under water?',
  },
  {
    body: 4,
    look: [0.67, -1.02],
    x: 0.82,
    y: 0.43,
    radius: 0.51,
    phase: 0.28,
    title: 'Where did the water go?',
    text: 'As Mars lost much of its atmosphere, liquid water became harder to keep at the surface. Some water escaped into space. Some remains frozen underground.',
  },
  {
    body: 5,
    look: [0.412, 0.53],
    x: 0.738,
    y: 0.51,
    radius: 0.39,
    phase: 0.57,
    title: 'Jupiter',
    text: 'Beyond the asteroid belt, sunlight has dwindled to a fraction of what reaches Earth. Look past the storms to a small, bright moon called Europa.',
  },
  {
    body: 5,
    look: [0.315, 0.12],
    x: -0.12,
    y: 0.46,
    radius: 0.57,
    phase: -0.12,
    moon: 9,
    title: 'Europa',
    text: 'As Europa moves around Jupiter, gravity stretches and relaxes the moon. That repeated flexing generates heat. Beneath the ice, an ocean likely spans the globe.',
  },
  {
    body: 6,
    look: [0.741, 0.14],
    x: 0.27,
    y: 0.5,
    radius: 0.165,
    phase: 0.21,
    title: 'Saturn',
    text: 'A small moon called Enceladus feeds one of Saturn’s outer rings. Each time it passes, it leaves a trail of ice grains behind.',
  },
  {
    body: 6,
    look: [0.67, 0.14],
    x: 1.175,
    y: 0.59,
    radius: 0.32,
    phase: -0.1,
    moon: 10,
    title: 'Enceladus',
    text: 'The Cassini spacecraft flew through plumes erupting from Enceladus. In the spray it found salts and organic molecules, samples of a sea hidden under ice.',
  },
  {
    body: 7,
    look: [0.6, -0.26],
    x: 0.73,
    y: 0.45,
    radius: 0.3,
    phase: -0.32,
    title: 'Uranus',
    text: 'Uranus travels almost on its side. At the height of summer, one pole points towards the Sun while the other faces deep space.',
  },
  {
    body: 7,
    look: [0.53, 0.36],
    x: 0.18,
    y: 0.55,
    radius: 0.47,
    phase: -0.68,
    title: 'Forty‑two years of night',
    text: 'A child born at polar sunset could reach middle age before sunrise. When the Sun finally returns, it stays above the horizon for another 42 years.',
  },
  {
    body: 8,
    look: [0.48, 0.53],
    x: 0.26,
    y: 0.53,
    radius: 0.36,
    phase: 0.35,
    title: 'Neptune',
    text: 'At the last planet, sunlight is about 900 times weaker than at home. Yet Neptune sends more energy into space than it receives from the Sun.',
  },
  {
    body: 8,
    look: [0.39, 0.18],
    x: 0.74,
    y: 0.39,
    radius: 0.13,
    phase: -0.48,
    title: 'Warmth from within',
    text: 'From here the Sun looks like a brilliant point. A world can still have heat of its own. On the way home, think of Europa flexing with every orbit.',
  },
  {
    body: 3,
    look: [0.73, 0.04],
    x: 0.5,
    y: 0.29,
    radius: 0.157,
    phase: 0.23,
    title: 'Back to blue',
    text: 'The habitable zone tells us where an ocean might lie open to the sky. Under a roof of ice, an ocean can survive far beyond it.',
  },
]
// More than one passage can share a camera shot.
export const passages = shots.flatMap((shot, chapter) => {
  const base = { chapter, text: shot.text, cooling: 0, reveal: 0 }
  if (chapter === 1)
    return [
      base,
      {
        ...base,
        cooling: 1,
        text: 'Farther from the Sun, Earth receives less light. As ice spreads, it reflects more sunlight back into space, cooling the ocean further.',
      },
      {
        ...base,
        cooling: -1,
        text: 'Bring Earth closer to the Sun and more seawater evaporates. Water vapour holds in heat, warming the air above the ocean.',
      },
    ]
  if (chapter === 6)
    return [
      base,
      {
        ...base,
        reveal: 1,
        text: 'Radar passes through the clouds to reveal volcanoes and vast lava plains. Down here, farther from the Sun than Mercury, it is even hotter.',
      },
    ]
  if (chapter === 10)
    return [
      base,
      {
        ...base,
        reveal: 1,
        text: 'Fill the northern lowlands and a coastline takes shape. We know there was a lake at Jezero. Whether Mars held an entire ocean is still an open question.',
      },
    ]
  if (chapter === 8)
    return [
      base,
      {
        ...base,
        reveal: 1,
        text: 'In infrared, the oceans still glow. High, cold clouds appear dark. Without greenhouse gases, more heat would escape and the surface would cool.',
      },
    ]
  return [base]
})
export const end = passages.length - 1
export function storyAt(position: number) {
  const i = Math.floor(position)
  const a = passages[i]!
  const b = passages[i + 1] ?? a
  const progress = position - i
  const mix = smooth((progress - 0.12) / 0.76)
  return {
    camera: a.chapter + (b.chapter - a.chapter) * progress,
    cooling:
      a.cooling +
      (b.cooling - a.cooling) *
        (a.chapter === 1 && b.chapter === 2
          ? smooth((progress - 0.55) / 0.3)
          : mix),
    reveal: a.reveal + (b.reveal - a.reveal) * mix,
  }
}
export const slug = (i: number) =>
  i === 0
    ? 'start'
    : i === 1
      ? 'prologue'
      : i === shots.length - 1
        ? 'home'
        : bodies[shots[i]!.body]!.name.toLowerCase() + (i % 2 ? '-story' : '')

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

// The world a shot is about: its moon when it has one.
export const subject = (shot: Shot) => shot.moon ?? shot.body

// After the opening, planets shrink as the viewport narrows below the design aspect.
export function viewScale(position: number, aspect: number) {
  return 1 - Math.min(1, position) * Math.max(0, 1 - aspect / DESIGN_ASPECT)
}

export function smooth(t: number) {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}

// In portrait the reading column sits below the system. Keep relative distances in planet units.
function frameY(y: number, aspect: number) {
  return aspect <= 0.8 ? 0.29 + ((y - 0.5) * aspect) / DESIGN_ASPECT : y
}

export function flight(position: number, cooling = 0, aspect = DESIGN_ASPECT) {
  const i = Math.floor(position)
  const shot = (index: number) => {
    const s = shots[index]!
    return index && aspect <= 0.8 ? { ...s, y: frameY(s.y, aspect) } : s
  }
  const orbit = shot(1)
  const earth = cooling
    ? {
        ...orbit,
        x: orbit.x - cooling * 0.024,
        y: orbit.y + cooling * 0.025,
        radius: orbit.radius * (1 + cooling * 0.14),
        phase: orbit.phase + cooling * 0.22,
      }
    : orbit
  const a = i === 1 ? earth : shot(i)
  const b = i === 0 ? earth : shot(Math.min(i + 1, shots.length - 1))
  const t = (position - i - 0.15) / 0.7
  const u = smooth(t)
  if (a.body === b.body) {
    // Interpolate the horizon separately so Earth stays in frame during the pullback.
    const radius = a.radius * (b.radius / a.radius) ** u
    const bank = (b.x > a.x ? -0.12 : 0.12) * Math.sin(Math.PI * u)
    return [
      {
        body: a.body,
        look: [
          a.look[0] + (b.look[0] - a.look[0]) * u,
          a.look[1] + (b.look[1] - a.look[1]) * u,
        ],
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
  // The Sun starts at the sunrise on Earth's present-day limb.
  const scale = orbit.radius * Math.min(1, aspect / DESIGN_ASPECT)
  const originX =
    i === 1 ? orbit.x + (scale * 0.775) / aspect : 0.5 - side * 0.095
  const originY =
    i === 1
      ? orbit.y - scale * 0.659
      : frameY(shots[i]!.y > 0.5 ? 0.38 : 0.62, aspect)
  return [
    {
      body: a.body,
      look: a.look,
      x: a.x + side * leave * (i === 7 ? 1.05 : 0.74),
      y: a.y + (a.y - originY) * leave,
      radius: a.radius * (1 + 0.18 * leave),
      phase: a.phase - 0.32 * leave,
    },
    {
      body: b.body,
      look: b.look,
      x: originX + (b.x - originX) * arrive,
      y: originY + (b.y - originY) * arrive,
      radius: (b.radius * arrive) / (2 - arrive),
      phase: b.phase - 0.46 * (1 - arrive),
    },
  ]
}

// The moons come into view beyond the retreating limb, then leave with their parent.
export function moonAt(position: number, aspect = DESIGN_ASPECT) {
  const europa = position < 13.5
  const body = europa ? 9 : 10
  const t = position - (europa ? 13 : 15)
  // Show the companion beside its parent before the close pass.
  const distant = 1 - smooth((Math.abs(t + 1) - 0.1) / 0.1)
  if (distant > 0)
    return {
      body,
      x: europa ? 0.519 : 0.53,
      y: frameY(europa ? 0.22 : 0.68, aspect),
      radius: 0.035 * distant,
      phase: 0.7,
    }
  const approach = smooth((t + 0.31) / 0.23)
  const exit = smooth((t - 0.12) / 0.23)
  const side = europa ? -1 : 1
  const size = (europa ? 0.178 : 0.15) * approach * (1 - exit)
  return {
    body,
    x: europa ? 0.427 : 0.574,
    y: frameY(0.5 + side * (0.4 * (1 - approach) + 0.48 * exit), aspect),
    radius: size,
    phase: 0.76,
  }
}
