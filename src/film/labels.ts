import type { Camera } from '../story/camera.ts'
import { type Vec, ramp } from '../story/math.ts'
import { names } from '../story/orbits.ts'
import { signs } from '../story/scene.ts'
import { onGround } from '../story/sites.ts'
import { pointed } from '../story/timeline.ts'
import { type Spot, place, project, seen } from './screen.ts'

export type Label = Spot & { name: string; opacity: number }

// Earth's name while it is pointed out from Saturn.
const foundAt = (time: number) => ramp((time - pointed - 1) / 0.6) * ramp((pointed + 14 - time) / 1)

// Where the points crowd together, Earth keeps its name and the others give way.
function spread(all: Label[]) {
  const first = [...all].sort((a, b) => Number(b.name === 'Earth') - Number(a.name === 'Earth'))
  first.forEach((l, k) => {
    for (const other of first.slice(0, k))
      if (other.opacity) l.opacity *= ramp((Math.hypot(l.x - other.x, (l.y - other.y) * 1.6) - 44) / 26)
  })
  return all
}
// Names beside the points of light, while the orbits are drawn.
export function nameWorlds(camera: Camera, chart: number, time: number): Label[] {
  const found = foundAt(time)
  if (!chart && !found) return []
  // From far out the inner worlds crowd the Sun. Saturn's trip needs only its own name and ours.
  const told = Math.hypot(...camera.among) > 12 ? ['Saturn'] : ['Venus', 'Mars']
  return spread(
    names.flatMap((name) => {
      const opacity = name === 'Earth' ? Math.max(chart, found) : told.includes(name) ? chart : 0
      const at = opacity ? place(name, camera) : undefined
      // Above the ring drawn around Earth, clear of Saturn.
      return at ? [{ name, opacity, x: at.x, y: at.y - 50 * found * (1 - chart) }] : []
    }),
  )
}

// The zones are told apart by name only from the viewpoint above them.
export function zonesShown({ among }: Camera, zone: number) {
  const away = Math.hypot(...among)
  return zone * ramp((away - 2.6) / 0.8) * ramp((7 - away) / 1)
}
// What the colours mean, for those who have never seen it before.
export function nameZones(camera: Camera, zone: number, age: number): Label[] {
  const opacity = zonesShown(camera, zone)
  if (!opacity) return []
  const { among } = camera
  // On the far side of the Sun, where no world stands in the way.
  const flat = Math.hypot(among[0], among[2])
  const behind = (r: number): Vec => [(-among[0] / flat) * r - among[0], -among[1], (-among[2] / flat) * r - among[2]]
  const wider = 1 + 0.3 * age
  return (
    [
      ['Sun', 0, 20],
      ['Too hot', 0.52, 0],
      ['Goldilocks zone', 1.2, 0],
      ['Too cold', 2.3, 0],
    ] as const
  ).flatMap(([name, r, lower]) => {
    const at = project(behind(r * wider), camera)
    return at ? [{ name, opacity, x: at.x, y: at.y + lower }] : []
  })
}
// What is what on the ground of Mars.
export function nameLand(camera: Camera, time: number): Label[] {
  return signs.flatMap(({ name, at, from, to }) => {
    const opacity = ramp((time - from) / 0.6) * ramp((to - time) / 0.6)
    const spot = opacity ? seen(at, { ...camera, ...onGround(camera, 'mars') }) : undefined
    return spot ? [{ ...spot, name, opacity }] : []
  })
}
// Every world on the map. A name at the very edge would be cut in half.
export function nameMap(camera: Camera, chart: number): Label[] {
  return spread(
    names.flatMap((name) => {
      const at = chart ? place(name, camera) : undefined
      if (!at) return []
      const inside = ramp((Math.min(at.x, innerWidth - at.x) - 34) / 16) * ramp((at.y - 4) / 16)
      return [{ ...at, name, opacity: chart * inside }]
    }),
  )
}
// Names in the way of what the pointer is told give way to it.
export function giveWay(labels: Label[], to?: Spot & { opacity: number }) {
  if (to)
    for (const l of labels)
      l.opacity *= 1 - to.opacity * ramp((95 - Math.hypot(l.x - to.x, (l.y - to.y + 24) * 2.4)) / 25)
  return labels
}
