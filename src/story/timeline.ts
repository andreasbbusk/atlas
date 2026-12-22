import { type Rig, cameraOf } from './camera.ts'
import { join } from './join.ts'
import { LASER } from './laser.ts'
import { curve, ease } from './math.ts'
import { PHOTO } from './photo.ts'
import type { Pose } from './pose.ts'
import { coverOf, onGround } from './sites.ts'
import { home } from './shots/home.ts'
import { mars } from './shots/mars.ts'
import { opening } from './shots/opening.ts'
import { saturn } from './shots/saturn.ts'
import type { Effect, Shot } from './shots/shot.ts'
import { venus } from './shots/venus.ts'

// The story is a pure function of one number, its time in seconds. It plays by itself, and waits
// at each act until the viewer presses.

export const shots: Shot[] = [opening, venus, mars, saturn, home]

export const starts = shots.map((_, i) => shots.slice(0, i).reduce((sum, s) => sum + s.dur, 0))
export const length = shots.reduce((sum, s) => sum + s.dur, 0)
export const shotAt = (time: number) =>
  Math.max(
    0,
    starts.findLastIndex((s) => s <= time),
  )

export const startOf = (id: Shot['id']) => starts[shots.findIndex((s) => s.id === id)]!
// Seconds since a shot began.
export const since = (id: Shot['id'], time: number) => time - startOf(id)

// Every move of the story on one clock. Some of them run on into the next shot.
const moves = shots.flatMap((s, i) =>
  s.moves.map((m) => ({
    ...m,
    from: m.from + starts[i]!,
    to: m.to + starts[i]!,
    at: (t: number) => m.at(t - starts[i]!),
  })),
)
export function poseAt(time: number): Pose {
  const k = Math.max(
    0,
    moves.findLastIndex((m) => m.from <= time),
  )
  const [m, n] = [moves[k]!, moves[k + 1]]
  if (time <= m.to || !n) return m.at(time)
  return join(m.at(time), n.at(time), ease((time - m.to) / (n.from - m.to)), m, n)
}

// The camera of the story, as shot `i` sees it.
export const cameraAt = (time: number, i = shotAt(time), rig?: Rig) =>
  cameraOf(poseAt(time), shots[i]!.name, rig, effectAt('shake', time, i), rig?.beat ?? time - starts[i]!)

export const groundAt = (time: number, i = shotAt(time), rig?: Rig) =>
  onGround(cameraAt(time, i, rig), shots[i]!.ground!)

export const coverAt = (time: number, i = shotAt(time)) => coverOf(cameraAt(time, i), shots[i]!.ground)

export function effectAt(name: Effect, time: number, i = shotAt(time)) {
  const track = shots[i]!.fx?.[name]
  return track ? curve(track, time - starts[i]!) : 0
}

export const lines = shots.flatMap((s, i) =>
  s.lines.map(([from, to, text], k) => ({
    from: from + starts[i]!,
    to: to + starts[i]!,
    text,
    title: s.card && !k ? s.title : undefined,
  })),
)
// A world's name comes with the first line spoken about it, not the one on the way there.
for (const [name, words] of [
  ['Mars', 'Mars is smaller'],
  ['Saturn', 'Its rings'],
] as const) {
  for (const l of lines) if (l.title === name) l.title = undefined
  lines.find((l) => l.text.startsWith(words))!.title = name
}
export const acts = shots.flatMap((s, i) => (s.acts ?? []).map((a) => ({ ...a, at: a.at + starts[i]! })))
export const photo = startOf('venus') + PHOTO
export const laser = startOf('mars') + LASER

// The moment Earth is pointed out, from Saturn.
export const pointed = startOf('saturn') + 36.6
// Where the arrow keys go: just before each act, and to each world's name.
export const stops = [
  ...acts.map((a) => Math.max(0, a.at - 1.5)),
  ...lines.filter((l) => l.title).map((l) => l.from - 1),
  length,
].sort((a, b) => a - b)
