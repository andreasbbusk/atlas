export const rad = Math.PI / 180
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const polar = (azimuth: number, elevation: number, r = 1): Vec => [
  r * Math.cos(elevation * rad) * Math.sin(azimuth * rad),
  r * Math.sin(elevation * rad),
  r * Math.cos(elevation * rad) * Math.cos(azimuth * rad),
]
export const mix = (a: Vec, b: Vec, x: number, y: number): Vec => [
  a[0] * x + b[0] * y,
  a[1] * x + b[1] * y,
  a[2] * x + b[2] * y,
]
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const unit = (a: Vec): Vec => mix(a, a, 1 / Math.hypot(...a), 0)
// Up, away from the plane of the orbits.
export const Y: Vec = [0, 1, 0]

export type Vec = [number, number, number]

// Values at given seconds.
export type Track = [time: number, value: number][]

export const ramp = (v: number) => clamp(v, 0, 1)

export const ease = (v: number) => {
  const s = clamp(v, 0, 1)
  return s * s * (3 - 2 * s)
}

// Monotone cubic through [time, value] marks. It never overshoots a mark,
// so a camera cannot swing through a planet between two safe distances.
export function curve(marks: readonly (readonly [number, number])[], time: number) {
  const last = marks.length - 1
  if (time <= marks[0]![0]) return marks[0]![1]
  if (time >= marks[last]![0]) return marks[last]![1]
  const i = marks.findLastIndex((m) => m[0] <= time)
  const slope = (k: number) => (marks[k + 1]![1] - marks[k]![1]) / (marks[k + 1]![0] - marks[k]![0])
  const tangent = (k: number) => {
    if (k === 0) return slope(0)
    if (k === last) return slope(last - 1)
    const [a, b] = [slope(k - 1), slope(k)]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  const [t0, v0] = marks[i]!
  const [t1, v1] = marks[i + 1]!
  const h = t1 - t0
  const u = (time - t0) / h
  return (
    v0 * (1 + 2 * u) * (1 - u) ** 2 +
    tangent(i) * h * u * (1 - u) ** 2 +
    v1 * u * u * (3 - 2 * u) +
    tangent(i + 1) * h * u * u * (u - 1)
  )
}
