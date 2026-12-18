import { id } from './bodies.ts'

// The aspect ratio the camera marks were composed at.
export const DESIGN_ASPECT = 1.55
// Scroll distance of one passage, in CSS pixels.
export const STEP = 1150
// Most of a step that wheel input may queue ahead of the camera.
export const QUEUE = 0.36

type Passage = {
  // Optional close-up and its invitation in the story.
  explore?: [view: 0 | 1 | 2, label: string]
  text: string
  cooling?: number
  reveal?: number
}

// Camera marks in viewport coordinates. Radius is measured in screen heights.
type Shot = Passage & {
  // URL fragment for links into the story.
  id: string
  moon?: number
  // Scroll drives this scene, so dragging only rotates in focus mode.
  locked?: boolean
  // How the camera leaves for the next shot: a pan clears text earliest.
  exit?: 'pan' | 'handoff'
  // How far the outgoing world travels sideways, in screen widths.
  leave?: number
  // Still views when WebGPU is missing: the default, then the revealed state.
  stills?: [string, string?]
  // Passages after the first one that share this camera shot.
  more?: Passage[]
  // Texture longitude in turns and camera pitch in radians.
  look: [number, number]
  body: number
  title: string
  x: number
  y: number
  radius: number
  phase: number
}

export const shots: Shot[] = [
  {
    id: 'start',
    body: id('Earth'),
    exit: 'handoff',
    look: [0.735, 0.14],
    x: 0.5,
    y: 1.76,
    radius: 1.14,
    phase: -1.08,
    title: 'The Goldilocks Paradox',
    text: 'Earth orbits at just the right distance from the Sun for liquid water. So why do we find oceans where sunlight barely reaches?',
  },
  {
    id: 'prologue',
    body: id('Earth'),
    locked: true,
    exit: 'handoff',
    look: [0.664, 0.14],
    x: 0.184,
    y: 0.59,
    radius: 0.485,
    phase: -0.91,
    title: 'A narrow strip of light',
    text: 'From here the oceans look permanent. How much would change if Earth drifted just a little farther from the Sun?',
    more: [
      {
        cooling: 1,
        text: 'Farther from the Sun, Earth receives less light. As ice spreads, it reflects more sunlight back into space, cooling the ocean further.',
      },
      {
        cooling: -1,
        text: 'Bring Earth closer to the Sun and more seawater evaporates. Water vapour holds in heat, warming the air above the ocean.',
      },
    ],
  },
  {
    id: 'sun',
    explore: [2, 'See totality'],
    body: id('Sun'),
    exit: 'pan',
    look: [0.593, 0.14],
    x: 0.81,
    y: 0.54,
    radius: 0.43,
    phase: 0.1,
    title: 'The Sun',
    text: 'The sunlight on your skin left this star a little over eight minutes ago. In that time it crossed 150 million kilometres of space.',
  },
  {
    id: 'sun-story',
    explore: [0, 'Explore the photosphere'],
    body: id('Sun'),
    look: [0.522, 0.14],
    x: 0.12,
    y: 0.86,
    radius: 0.59,
    phase: 0.4,
    title: 'Light spreads out',
    text: 'Follow a beam of sunlight out into space. At twice the distance, the same light spreads over four times the area. Each square metre gets a quarter of the energy.',
  },
  {
    id: 'mercury',
    explore: [2, 'Visit the north pole'],
    body: id('Mercury'),
    look: [0.45, 0.14],
    x: 0.71,
    y: 0.46,
    radius: 0.23,
    phase: -0.24,
    title: 'Mercury',
    text: 'Here the Sun looks three times wider than it does from Earth. At noon the ground can reach 430 °C. Yet the closest planet to the Sun holds water ice.',
  },
  {
    id: 'mercury-story',
    explore: [1, 'See Mercury at dusk'],
    body: id('Mercury'),
    stills: ['Mercury-pole'],
    look: [0.37, -1.23],
    x: 0.226,
    y: 0.52,
    radius: 0.48,
    phase: -0.12,
    title: 'Where noon never comes',
    text: 'At the poles the Sun skims the horizon. A crater rim can keep the ground below in permanent shadow. Ice survives just beyond the reach of daylight.',
  },
  {
    id: 'venus',
    explore: [0, 'Compare clouds and radar'],
    body: id('Venus'),
    exit: 'pan',
    stills: ['Venus-clouds', 'Venus-radar'],
    look: [0.309, 0.14],
    x: 0.19,
    y: 0.55,
    radius: 0.47,
    phase: 0.21,
    title: 'Venus',
    text: 'Clouds of sulfuric acid hide every mountain and crater on Venus. How do we know what lies beneath?',
    more: [
      {
        reveal: 1,
        explore: [1, 'Read the radar map'],
        text: 'Radar passes through the clouds to reveal volcanoes and vast lava plains. Down here, farther from the Sun than Mercury, it is even hotter.',
      },
    ],
  },
  {
    id: 'venus-story',
    explore: [2, 'Survey the highlands'],
    body: id('Venus'),
    exit: 'handoff',
    leave: 1.05,
    look: [0.238, 0.14],
    x: 0.99,
    y: 0.72,
    radius: 0.62,
    phase: -0.19,
    title: 'Heat held captive',
    text: 'A thick atmosphere of carbon dioxide slows the escape of heat. Even at midnight, the rocks are hot enough to melt lead.',
  },
  {
    id: 'earth',
    explore: [1, 'Follow the Nile at night'],
    body: id('Earth'),
    locked: true,
    exit: 'pan',
    stills: ['Earth-night', 'Earth-heat'],
    look: [0.644, -0.61],
    x: 0.795,
    y: 0.52,
    radius: 0.47,
    phase: -1.48,
    title: 'After sunset',
    text: 'Long after the last sunlight leaves the ocean, Earth is still giving off heat. Greenhouse gases absorb some of it and radiate it back towards us.',
    more: [
      {
        reveal: 1,
        explore: [2, 'Compare heat and light'],
        text: 'In infrared, warm oceans glow through gaps in cold clouds. Without greenhouse gases, more heat would escape and the surface would cool.',
      },
    ],
  },
  {
    id: 'earth-story',
    explore: [0, 'Find the Nile in daylight'],
    body: id('Earth'),
    look: [0.68, 0.02],
    x: 0.08,
    y: 0.86,
    radius: 0.68,
    phase: -0.28,
    title: 'The habitable zone',
    text: 'There is a range of orbits where a rocky planet with the right atmosphere could keep liquid water on its surface. Our next stop lies near its outer edge.',
  },
  {
    id: 'mars',
    explore: [1, 'Explore the lowlands'],
    body: id('Mars'),
    exit: 'pan',
    stills: ['Mars', 'Mars-ocean'],
    look: [0.68, -0.55],
    x: 0.25,
    y: 0.54,
    radius: 0.46,
    phase: 0.14,
    title: 'Mars',
    text: 'A river once emptied into a lake in Jezero Crater. Its delta is still there. How much of the rest of Mars lay under water?',
    more: [
      {
        reveal: 1,
        explore: [2, 'Trace a possible coastline'],
        text: 'Fill the northern lowlands and a coastline takes shape. It follows today’s terrain. Whether an ocean ever reached this far is still an open question.',
      },
    ],
  },
  {
    id: 'mars-story',
    explore: [0, 'Trace Valles Marineris'],
    body: id('Mars'),
    stills: ['Mars-pole'],
    look: [0.67, -1.02],
    x: 0.82,
    y: 0.43,
    radius: 0.51,
    phase: 0.28,
    title: 'Where did the water go?',
    text: 'As Mars lost much of its atmosphere, liquid water became harder to keep at the surface. Some water escaped into space. Some remains frozen underground.',
  },
  {
    id: 'jupiter',
    explore: [1, 'Find the Great Red Spot'],
    body: id('Jupiter'),
    look: [0.37, 0.38],
    x: 0.738,
    y: 0.51,
    radius: 0.39,
    phase: 0.57,
    title: 'Jupiter',
    text: 'Out here, sunlight has grown faint. Look past Jupiter’s swirling clouds to the small, bright moon beside them. That’s Europa.',
  },
  {
    id: 'jupiter-story',
    explore: [1, 'Trace the cracks in the ice'],
    body: id('Jupiter'),
    look: [0.315, 0.12],
    x: -0.12,
    y: 0.46,
    radius: 0.57,
    phase: -0.12,
    moon: id('Europa'),
    title: 'Europa',
    text: 'Dark cracks cross Europa’s ice. Jupiter’s gravity flexes the moon, generating heat. Beneath the ice, an ocean likely spans the globe.',
  },
  {
    id: 'saturn',
    explore: [1, 'Find the Cassini Division'],
    body: id('Saturn'),
    look: [0.741, 0.14],
    x: 0.27,
    y: 0.5,
    radius: 0.165,
    phase: 0.21,
    title: 'Saturn',
    text: 'Far beyond Saturn’s bright rings lies a faint one fed by a single moon. Where does Enceladus get all that ice?',
  },
  {
    id: 'saturn-story',
    explore: [2, 'See the ice jets'],
    body: id('Saturn'),
    look: [0.67, 0.14],
    x: 1.175,
    y: 0.59,
    radius: 0.32,
    phase: -0.1,
    moon: id('Enceladus'),
    title: 'Enceladus',
    text: 'Look below the south pole. Cassini flew through those jets of ice and found salts and organic molecules from the ocean below.',
  },
  {
    id: 'uranus',
    explore: [0, 'Follow the tilted rings'],
    body: id('Uranus'),
    look: [0.6, -0.26],
    x: 0.73,
    y: 0.45,
    radius: 0.3,
    phase: -0.32,
    title: 'Uranus',
    text: 'Uranus spins on its side. At midsummer one pole points almost straight at the Sun. The other lies in darkness.',
  },
  {
    id: 'uranus-story',
    explore: [1, 'See the polar night'],
    body: id('Uranus'),
    stills: ['Uranus-night'],
    look: [0.53, 0.36],
    x: 0.18,
    y: 0.55,
    radius: 0.47,
    phase: -0.68,
    title: 'Forty‑two years of night',
    text: 'A child born at polar sunset could reach middle age before sunrise. When the Sun finally returns, it stays above the horizon for another 42 years.',
  },
  {
    id: 'neptune',
    explore: [1, 'Find the Great Dark Spot'],
    body: id('Neptune'),
    look: [0.546, 0.32],
    x: 0.26,
    y: 0.53,
    radius: 0.36,
    phase: 0.35,
    title: 'Neptune',
    text: 'Storms still churn here, where sunlight is about 900 times weaker than at home. Neptune gives off more energy than it receives from the Sun.',
  },
  {
    id: 'neptune-story',
    explore: [2, 'See the cloud tops'],
    body: id('Neptune'),
    look: [0.39, 0.18],
    x: 0.74,
    y: 0.39,
    radius: 0.13,
    phase: -0.48,
    title: 'Warmth from within',
    text: 'From here the Sun looks like a brilliant point. A world can still have heat of its own. On the way home, think of Europa flexing with every orbit.',
  },
  {
    id: 'home',
    body: id('Earth'),
    look: [0.73, 0.04],
    x: 0.5,
    y: 0.29,
    radius: 0.157,
    phase: 0.23,
    title: 'Back to blue',
    text: 'The habitable zone tells us where an ocean might lie open to the sky. Under a roof of ice, an ocean can survive far beyond it.',
  },
]
// Each shot opens with its own text, then any passages that share its camera.
export const passages = shots.flatMap((shot, chapter) =>
  [shot, ...(shot.more ?? [])].map((p) => ({
    chapter,
    text: p.text,
    explore: p.explore ?? shot.explore,
    cooling: p.cooling ?? 0,
    reveal: p.reveal ?? 0,
  })),
)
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
        // Hold the changed orbit until the camera has left it.
        (a.chapter !== b.chapter ? smooth((progress - 0.55) / 0.3) : mix),
    reveal: a.reveal + (b.reveal - a.reveal) * mix,
  }
}
export const slug = (i: number) => shots[i]!.id

// Index of a shot by its id. Throws at load time if a shot is renamed.
export function at(shot: string) {
  const i = shots.findIndex((s) => s.id === shot)
  if (i < 0) throw new Error('No shot ' + shot)
  return i
}

// Still view for a body in a shot, switching to the revealed state halfway.
export function still(shot: number, body: number, reveal: number) {
  const s = shots[shot]!
  if (s.body !== body || !s.stills) return
  return (reveal >= 0.5 && s.stills[1]) || s.stills[0]
}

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
      x: a.x + side * leave * (shots[i]!.leave ?? 0.74),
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
const moonShots = shots.flatMap((s, i) => (s.moon === undefined ? [] : [i]))

export function moonAt(position: number, aspect = DESIGN_ASPECT) {
  const index = moonShots.find((i) => position < i + 0.5) ?? moonShots.at(-1)!
  const body = shots[index]!.moon!
  const europa = body === id('Europa')
  const t = position - index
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

// Story lighting the shader blends in, keyed to shots by id rather than by number.
export function effectsAt(position: number) {
  const near = (shot: string) => Math.abs(position - at(shot))
  return {
    // Venus keeps its cloud deck until the radar passage has played.
    veil: position <= at('venus') ? 1 : 0,
    // City lights brighten for the scene on Earth's night side.
    night: 1 - smooth((near('earth') - 0.2) / 0.6),
    // A distant Sun ahead of the return flight from Neptune.
    homeSun: 1 - smooth((near('neptune-story') - 0.15) / 0.35),
    // One light grows from Earth's sunrise into the solar disc.
    flare:
      smooth((position - 0.65) / 0.29) *
      (1 - smooth((position - at('sun-story')) / 0.55)),
    // Before the prologue the flare sits on Earth's limb; it then follows the Sun.
    flareFrom:
      position < at('prologue') ? 'limb' : position >= at('sun') ? 'first' : 'second',
  } as const
}

// Opacity of the reading column and of the active paragraph at a scroll position.
export function readingFade(position: number) {
  const chapter = Math.round(position)
  const offset = Math.abs(position - chapter)
  const next = passages[chapter + Math.sign(position - chapter)]
  if (next?.chapter === passages[chapter]!.chapter)
    return { panel: 1, text: Math.min(1, (0.5 - offset) / 0.16) }
  // Clear the reading column before a close-up crosses the frame.
  const exit = shots[Math.floor(storyAt(position).camera)]?.exit
  const clearAt = exit === 'pan' ? 0.235 : exit === 'handoff' ? 0.38 : 0.5
  return {
    panel: clamp((clearAt - offset) / (exit === 'pan' ? 0.13 : 0.18), 0, 1),
    text: 1,
  }
}
