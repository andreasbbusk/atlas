type Body = {
  name: string
  type: string
  diameter: string
  year?: string
  // Surface map in public/maps. Defaults to the lowercase name.
  map?: string
  // Second map the shader blends in for a reveal.
  detail?: string
  // Disc radius in screen heights when centred in focus mode.
  focus?: number
  // Disc radius as a fraction of the still image width in public/views.
  still?: number
  // Outermost drawn radius, in planet radii (Saturn's rings).
  extent?: number
}

const list = [
  { name: 'Sun', type: 'Star', diameter: '1,400,000' },
  {
    name: 'Mercury',
    type: 'Rocky planet',
    diameter: '4,879',
    year: '88 days',
  },
  {
    name: 'Venus',
    type: 'Rocky planet',
    diameter: '12,104',
    year: '225 days',
    detail: 'venus_clouds.jpg',
  },
  {
    name: 'Earth',
    type: 'Rocky planet',
    diameter: '12,756',
    year: '365 days',
    map: 'earth_daymap.jpg',
  },
  {
    name: 'Mars',
    type: 'Rocky planet',
    diameter: '6,792',
    year: '687 days',
    detail: 'mars_elevation.png',
  },
  {
    name: 'Jupiter',
    type: 'Gas giant',
    diameter: '142,984',
    year: '11.9 years',
  },
  {
    name: 'Saturn',
    type: 'Gas giant',
    diameter: '120,536',
    year: '29.4 years',
    focus: 0.2,
    still: 0.219,
    extent: 2.33,
  },
  {
    name: 'Uranus',
    type: 'Ice giant',
    diameter: '51,118',
    year: '84 years',
    focus: 0.225,
  },
  {
    name: 'Neptune',
    type: 'Ice giant',
    diameter: '49,528',
    year: '165 years',
  },
  {
    name: 'Europa',
    type: 'Moon of Jupiter',
    diameter: '3,100',
    year: '3.5 days',
    focus: 0.32,
    still: 0.32,
  },
  {
    name: 'Enceladus',
    type: 'Moon of Saturn',
    diameter: '504',
    year: '32.9 hours',
    focus: 0.32,
    still: 0.32,
  },
] as const satisfies readonly Body[]

export const bodies: readonly (Body & { name: BodyName })[] = list
export type BodyName = (typeof list)[number]['name']

// Shader and story refer to bodies by index; look them up by name so a typo fails to compile.
export const id = (name: BodyName) => bodies.findIndex((b) => b.name === name)

const body = (i: number) => bodies[i]!
export const surfaceMap = (i: number) =>
  body(i).map ?? body(i).name.toLowerCase() + '.jpg'
export const detailMap = (i: number) => body(i).detail
export const focusRadius = (i: number) => body(i).focus ?? 0.37
export const stillRadius = (i: number) => body(i).still ?? 0.406
export const extent = (i: number) => body(i).extent ?? 1
