import { floorAt } from '../story/floor.ts'
import { ROUTE } from '../story/rover.ts'
import { groundAt, length, shotAt, shots } from '../story/timeline.ts'

// How tall each of the six scanned stones is, in shares of half its width.
const SHAPES = [0.96, 1.04, 0.62, 0.45, 0.79, 0.71]
// Drawn from their largest coordinate, as the pack stores them.
const LARGEST = [1, 1.04, 1, 1, 1, 1]

// Where the loose rocks lie. Mars has many small ones and few large ones, more on the slopes than
// in the sand the river left, and in clusters. The same every time.
export function scatter() {
  let seed = 7
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const out = SHAPES.flatMap(() => [[], []] as number[][])
  const clusters = Array.from({ length: 70 }, () => [spread(0.9), spread(0.9), 0.01 + 0.05 * random()] as const)
  function spread(reach: number) {
    return (random() < 0.5 ? -1 : 1) * reach * random() ** 1.7
  }
  // Where the camera passes low, so no rock fills the picture.
  const eyes: [number, number][] = []
  for (let t = 0; t < length; t += 0.25) {
    if (shots[shotAt(t)]!.ground !== 'mars') continue
    const {
      eye: [x, y, z],
    } = groundAt(t)
    if (Math.hypot(x, z) < 0.3 && y - floorAt(x, z) < 0.03) eyes.push([x, z])
  }
  const [[tx, tz], [wx, wz]] = [ROUTE.to, ROUTE.way]
  for (let i = 0; i < 11000; i++) {
    let [x, z] = [0.03 + spread(1), spread(1)]
    if (random() < 0.45) {
      const [cx, cz, wide] = clusters[Math.floor(random() * clusters.length)]!
      ;[x, z] = [cx + (random() - 0.5) * wide * 2, cz + (random() - 0.5) * wide * 2]
    }
    const away = Math.hypot(x - 0.02, z)
    // Half its width, in units of 100 metres: from three centimetres up to most of a metre.
    const size = Math.min(0.009, 0.0003 * random() ** -0.62)
    if (size < away * 0.0022) continue
    // Clear of the wheels.
    const s = (x - tx) * wx + (z - tz) * wz
    const off = Math.abs((x - tx) * wz - (z - tz) * wx - 0.028 * (1 - Math.cos(13 * s)))
    if (off < 0.0155 + size && s > -0.5 && s < 0.016 && size > 0.0002) continue
    if (Math.hypot(x, z) < 0.0085 + size) continue
    if (eyes.some(([a, b]) => Math.hypot(a - x, b - z) < 0.006 + size * 2)) continue
    const shape = Math.floor(random() * SHAPES.length)
    const squash = 0.6 + 0.4 * random()
    const scale = size * LARGEST[shape]!
    // Half of them are only the tops of buried ones.
    const deep = SHAPES[shape]! * squash * (0.18 + 0.4 * random())
    const near = size > away * 0.012
    out[shape * 2 + (near ? 0 : 1)]!.push(
      x,
      z,
      scale,
      deep / LARGEST[shape]!,
      random() * 6.283,
      (random() - 0.5) * 0.5,
      squash,
      random(),
    )
  }
  // The one the rover came for: a metre long, low and pointed. Its seed is what marks it.
  out[6]!.push(0, 0, 0.0052, 0.06, 0.5, 0, 0.55, 2)
  return out.map((list) => new Float32Array(list))
}
