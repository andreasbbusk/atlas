import { type Vec, clamp, cross, dot, ease, mix, polar, rad, unit } from './math.ts'
import { orbits } from './orbits.ts'
import { type Pose, from, pose } from './pose.ts'
import type { Move } from './moves.ts'

type Turn = [number, number, number, number]
function turned({ right: a, up: b, forward }: Pose): Turn {
  const c = mix(forward, forward, -1, 0)
  // Four ways to write the same turn. The one with the largest first part is exact.
  const ways: Turn[] = [
    [1 + a[0] + b[1] + c[2], b[2] - c[1], c[0] - a[2], a[1] - b[0]],
    [b[2] - c[1], 1 + a[0] - b[1] - c[2], b[0] + a[1], c[0] + a[2]],
    [c[0] - a[2], b[0] + a[1], 1 - a[0] + b[1] - c[2], c[1] + b[2]],
    [a[1] - b[0], c[0] + a[2], c[1] + b[2], 1 - a[0] - b[1] + c[2]],
  ]
  const best = ways.reduce((m, w, k) => (w[k]! > m[ways.indexOf(m)]! ? w : m))
  const size = Math.hypot(...best)
  return best.map((v) => v / size) as Turn
}
function axes([w, x, y, z]: Turn): Vec[] {
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
    [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
    [-2 * (x * z + y * w), -2 * (y * z - x * w), 2 * (x * x + y * y) - 1],
  ]
}

function slerp(a: Vec, b: Vec, u: number): Vec {
  const angle = Math.acos(clamp(dot(a, b), -1, 1))
  if (angle < 1e-6) return unit(mix(a, b, 1 - u, u))
  return mix(a, b, Math.sin((1 - u) * angle) / Math.sin(angle), Math.sin(u * angle) / Math.sin(angle))
}
// Round in azimuth and up in elevation, so no way leads over a pole.
function swing(a: Vec, b: Vec, u: number): Vec {
  const [from, to] = [Math.atan2(a[0], a[2]) / rad, Math.atan2(b[0], b[2]) / rad]
  const [low, high] = [Math.asin(a[1]) / rad, Math.asin(b[1]) / rad]
  return polar(from + (((to - from + 540) % 360) - 180) * u, low + (high - low) * u)
}

// How much of the way between two worlds is behind, given how small a part of it each end is.
function voyage(first: number, last: number, e: number) {
  const [a, b] = [Math.log(first), -Math.log(last)]
  const at = (u: number) => 1 / (1 + Math.exp(-(a + (b - a) * u)))
  return (at(e) - at(0)) / (at(1) - at(0))
}
// From one view to another, about a spot that both can see. Where that spot stands on screen
// goes straight from its old place to its new one, and the camera is turned to suit.
// `left` is how far off the world is that it leaves for another one. The way away from that grows as
// evenly as the way to the next one shrinks, so neither of them jumps.
export function between(a: Pose, b: Pose, spot: Vec, e: number, how: { ground?: boolean; left?: number } = {}): Pose {
  if (e <= 0) return a
  if (e >= 1) return b
  const { world } = a
  const lerp = (x: number, y: number, k: number) => x + (y - x) * k
  const [offA, offB] = [mix(a.eye, spot, 1, -1), mix(b.eye, spot, 1, -1)]
  const [la, lb] = [Math.hypot(...offA), Math.hypot(...offB)]
  const flown = how.left ? voyage(how.left / la, lb / la, e) : 0
  const path = how.left ? Math.log(1 - flown * (1 - lb / la)) / Math.log(lb / la) : e
  const away = Math.exp(lerp(Math.log(la), Math.log(lb), path))
  // Low over the ground it goes nearly straight in and out. The way round is flown high up.
  const high = (d: number) => d ** 0.35 / (d ** 0.35 + 1)
  // Between worlds it comes round early, far from both. The next one is then met head on, and nothing
  // behind it swings across the picture.
  const round = how.ground
    ? (high(away) - high(la)) / (high(lb) - high(la))
    : how.left
      ? lerp(path, ease(flown), 0.3)
      : path
  const dir = how.ground ? slerp(unit(offA), unit(offB), round) : swing(unit(offA), unit(offB), round)
  const seen = (p: Pose, off: Vec) => unit([-dot(off, p.right), -dot(off, p.up), -dot(off, p.forward)])
  // Close to a world the camera first turns to it, or it would shrink away outside the picture.
  const look = !how.ground && la < 2.5 ? 1 - (1 - e) ** 5 : e
  const [x, y, z] = unit(mix(seen(a, offA), seen(b, offB), 1 - look, look))
  const rest = {
    world,
    eye: mix(spot, dir, 1, away),
    target: spot,
    fov: lerp(a.fov, b.fov, e),
    shift: lerp(a.shift, b.shift, e),
  }
  if (!how.ground) {
    // Out in space the horizon of the orbits stays level.
    const pitch = Math.asin(clamp(-dir[1] / Math.hypot(y, z), -1, 1)) - Math.atan2(y, z)
    const heading = Math.atan2(-dir[0], -dir[2]) + Math.atan2(x, z * Math.cos(pitch) - y * Math.sin(pitch))
    const { target, fov, shift } = rest
    return pose(world, rest.eye, polar(heading / rad, pitch / rad), target, fov, shift)
  }
  const [p, q] = [turned(a), turned(b)]
  const same = p.reduce((sum, v, k) => sum + v * q[k]!, 0)
  const angle = Math.acos(Math.min(1, Math.abs(same)))
  const [u, v] =
    angle < 1e-6 ? [1 - e, e] : [Math.sin((1 - e) * angle) / Math.sin(angle), Math.sin(e * angle) / Math.sin(angle)]
  const [right, up, forward] = axes(p.map((w, k) => w * u + q[k]! * v * Math.sign(same || 1)) as Turn) as [
    Vec,
    Vec,
    Vec,
  ]
  // The smallest turn that puts the spot in its place.
  const now = mix(mix(right, up, x, y), forward, 1, z)
  const to = mix(dir, dir, -1, 0)
  const c = cross(now, to)
  const fix = (w: Vec) => mix(mix(w, cross(c, w), 1, 1), cross(c, cross(c, w)), 1, 1 / (1 + dot(now, to)))
  return { ...rest, right: fix(right), up: fix(up), forward: fix(forward) }
}

// Turn about the spot on the ground if there is one, or else the world that is close by.
export function join(a: Pose, b: Pose, e: number, m: Partial<Move>, n: Partial<Move>) {
  const ground = m.ground || n.ground
  const leader = n.ground || (m.far && !m.ground) ? b : a
  // Straight from one world to the next, the next one is what both of them show.
  const flight = b.world !== a.world && !m.far && !ground
  const left = flight ? (Math.hypot(...a.eye) * orbits[a.world].radius) / orbits[b.world].radius : 0
  const { world, target } = flight ? b : leader
  return between(from(world, a), from(world, b), ground ? target : [0, 0, 0], e, { ground, left })
}
