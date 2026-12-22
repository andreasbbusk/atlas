import { ref } from 'vue'
import { type Pose, among, around, from } from '../story/pose.ts'
import { cameraOf } from '../story/camera.ts'
import { join } from '../story/join.ts'
import { clamp, ease, polar } from '../story/math.ts'
import { type WorldName, names } from '../story/orbits.ts'
import { valleyFrom } from '../story/rover.ts'
import { length, startOf } from '../story/timeline.ts'
import { probeFrom } from '../story/venera.ts'
import { type World, worlds } from '../story/worlds.ts'

// The solar system as a map to wander in, after the story. There are three kinds of place:
// over all the orbits, beside a world, and down on the ground of two of them.
type Level = 'map' | 'world' | 'ground'
type View = { az: number; el: number; away: number }
type Place = { level: Level; name: WorldName; pose: () => Pose }

// The moment of the story whose machines stand on the ground, and how close the camera may come.
const scenes: Partial<Record<WorldName, { time: number; view: View; reach: [number, number] }>> = {
  Venus: {
    time: startOf('venus') + 82,
    view: { az: 132, el: 14, away: Math.log(7) },
    reach: [Math.log(5.6), Math.log(16)],
  },
  Mars: {
    time: startOf('mars') + 90,
    view: { az: 205, el: 9, away: Math.log(0.06) },
    reach: [Math.log(0.045), Math.log(0.2)],
  },
}
const REACH = { inner: Math.log(5.6), outer: Math.log(62) }
const limits = (level: Level, name: WorldName): { el: [number, number]; away: [number, number] } =>
  level === 'map'
    ? { el: [12, 80], away: [Math.log(2.4), Math.log(75)] }
    : level === 'world'
      ? { el: [-70, 70], away: [Math.log(name === 'Saturn' ? 3.4 : 1.7), Math.log(name === 'Saturn' ? 14 : 9)] }
      : { el: [name === 'Mars' ? 5 : 9, 60], away: scenes[name]!.reach }

export function createMap() {
  const level = ref<Level>('map')
  const name = ref<WorldName>('Earth')
  const moving = ref(false)
  // Whether the map shows the outer worlds.
  const outer = ref(false)
  // Where each camera is, and where the hand has asked it to be.
  const now: Record<Level, View> = {
    map: { az: 98, el: 40, away: REACH.inner },
    world: { az: 0, el: 0, away: 0 },
    ground: { az: 0, el: 0, away: 0 },
  }
  const goal = structuredClone(now)
  let here: Place = place('map', 'Earth')
  let last: Place | undefined
  let queued: [Level, WorldName] | undefined
  let part = 1
  let clock = 0

  function place(level: Level, name: WorldName): Place {
    const v = now[level]
    const pose = () =>
      level === 'map'
        ? among(name, polar(v.az, v.el, Math.exp(v.away)), [0, 0, 0], 36, 0)
        : level === 'world'
          ? around(name, v.az, v.el, Math.exp(v.away), 34, 0.42)
          : name === 'Venus'
            ? probeFrom(82, v.az, v.el, Math.exp(v.away))
            : valleyFrom(90, v.az, v.el, Math.exp(v.away), 5, 0)
    return { level, name, pose }
  }
  const set = (level: Level, view: View) => Object.assign(goal[level], view)
  function go(to: Level, body = name.value) {
    if (part < 1) return void (queued = [to, body])
    if (to === level.value && body === name.value) return
    // The worlds pass by on the map, never straight from one to the next.
    if (level.value !== 'map' && body !== name.value) {
      queued = [to, body]
      to = 'map'
      body = name.value
    }
    last = here
    const beside: View = { az: body === 'Mars' ? 34 : -52, el: 12, away: Math.log(body === 'Saturn' ? 8.6 : 5) }
    if (to === 'world' && last.level === 'map') Object.assign(now.world, beside)
    // Every landing starts on the side of the world the place is on.
    if (last.level === 'world' && to === 'ground') set('world', beside)
    if (to === 'world') {
      if (last.level === 'ground') Object.assign(now.world, beside)
      set('world', beside)
    }
    if (to === 'ground') {
      Object.assign(now.ground, scenes[body]!.view)
      set('ground', scenes[body]!.view)
    }
    here = place(to, body)
    level.value = to
    name.value = body
    part = 0
    moving.value = true
  }
  return {
    level,
    name,
    moving,
    outer,
    go,
    // Leave the story from wherever it is.
    enter(pose: Pose) {
      Object.assign(now.map, { az: 98, el: 40, away: REACH.inner })
      set('map', now.map)
      outer.value = false
      last = { level: 'world', name: 'Earth', pose: () => pose }
      here = place('map', 'Earth')
      level.value = 'map'
      name.value = 'Earth'
      queued = undefined
      clock = part = 0
      moving.value = true
    },
    turn(x: number, y: number) {
      const [g, { el }] = [goal[level.value], limits(level.value, name.value)]
      g.az -= x * 0.22
      g.el = clamp(g.el + y * 0.16, ...el)
    },
    zoom(by: number) {
      const [g, { away }] = [goal[level.value], limits(level.value, name.value)]
      g.away = clamp(g.away + by, ...away)
      outer.value = goal.map.away > Math.log(16)
    },
    reach(wide: boolean) {
      goal.map.away = wide ? REACH.outer : REACH.inner
      outer.value = wide
    },
    step(delta: number) {
      clock += delta
      for (const key of ['map', 'world', 'ground'] as const)
        for (const k of ['az', 'el', 'away'] as const)
          now[key][k] += (goal[key][k] - now[key][k]) * (1 - Math.exp(-delta * (k === 'away' ? 3.2 : 6)))
      if (part >= 1) return
      part = Math.min(
        1,
        part + (delta / (last?.level === 'ground' || here.level === 'ground' ? 7 : 5)) * (queued ? 1.8 : 1),
      )
      if (part < 1) return
      moving.value = false
      const then = queued
      queued = undefined
      if (then) go(...then)
    },
    // What the renderer needs, as frameAt gives it for the story.
    frame() {
      const world = worlds[name.value]
      const e = ease(part)
      const pose =
        part < 1
          ? join(
              last!.pose(),
              here.pose(),
              e,
              { far: last!.level === 'map', ground: last!.level === 'ground' },
              { far: here.level === 'map', ground: here.level === 'ground' },
            )
          : here.pose()
      const open = here.level === 'map' ? e : last?.level === 'map' ? 1 - e : 0
      const chart = clamp(open * 2 - 1, 0, 1)
      return {
        world,
        camera: cameraOf(from(name.value, pose), name.value),
        next: [] as World[],
        time: scenes[name.value]?.time ?? length - 0.1,
        spun: (world.spin ?? 0) * clock,
        chart,
        zone: chart,
        age: 0,
        glow: Object.fromEntries(names.map((n) => [n, 0.5 + 0.7 * chart])) as Record<WorldName, number>,
      }
    },
  }
}
export type SolarMap = ReturnType<typeof createMap>
