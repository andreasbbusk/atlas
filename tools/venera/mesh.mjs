// A mesh under construction, and the shapes it is made of. Metres, y up.
// Long parts are cut up at least this often: how dark a spot is, is known at the corners only.
const STEP = 0.05
export const mesh = { position: [], normal: [], paint: [], matter: [], part: [], index: [] }
export const TAU = Math.PI * 2

export const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k)
export const unit = (a) => {
  const l = Math.hypot(...a) || 1
  return a.map((v) => v / l)
}
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
// Around the axis: an angle, a distance from it and a height.
export const at = (angle, r, y) => [r * Math.cos(angle), y, r * Math.sin(angle)]
export const around = (n, make, offset = 0) => {
  for (let i = 0; i < n; i++) make(((i + offset) / n) * TAU, i)
}

// A material: colour, roughness, how metallic, and how creased its surface is.
function put(position, normal, { paint, rough, metal, crease = 0 }, part = 0) {
  mesh.position.push(...position)
  mesh.normal.push(...unit(normal))
  mesh.paint.push(...paint)
  mesh.matter.push(rough, metal, 1, crease)
  mesh.part.push(part)
  return mesh.part.length - 1
}

// A smooth line through points.
export function spline(points) {
  const point = (i) => points[Math.max(0, Math.min(points.length - 1, i))]
  return (t) => {
    const s = Math.max(0, Math.min(1, t)) * (points.length - 1)
    const i = Math.min(points.length - 2, Math.floor(s))
    const u = s - i
    const [a, b, c, d] = [point(i - 1), point(i), point(i + 1), point(i + 2)]
    return b.map(
      (v, k) =>
        v + 0.5 * u * (c[k] - a[k] + u * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + u * (3 * (v - c[k]) + d[k] - a[k]))),
    )
  }
}

// A surface over two numbers from 0 to 1. `tint` may change its colour from place to place.
export function sheet(f, nu, nv, material, { part = 0, tint } = {}) {
  const ids = []
  const e = 1e-4
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const [u, v] = [i / nu, j / nv]
      const normal = cross(add(f(u + e, v), f(u - e, v), -1), add(f(u, v + e), f(u, v - e), -1))
      ids.push(put(f(u, v), normal, tint ? { ...material, paint: tint(u, v, material.paint) } : material, part))
    }
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const [a, b] = [i * (nv + 1) + j, (i + 1) * (nv + 1) + j]
      mesh.index.push(ids[a], ids[b], ids[a + 1], ids[a + 1], ids[b], ids[b + 1])
    }
}
// Turned on a lathe from [radius, height] marks: with sharp edges, or as one smooth curve.
export function lathe(marks, material, { round = 96, smooth = 0, ...more } = {}) {
  if (smooth) {
    const line = spline(marks)
    sheet((u, v) => at(u * TAU, ...line(v)), round, smooth, material, more)
    return
  }
  for (let k = 1; k < marks.length; k++) {
    const [[r0, y0], [r1, y1]] = [marks[k - 1], marks[k]]
    sheet(
      (u, v) => at(u * TAU, r0 + (r1 - r0) * v, y0 + (y1 - y0) * v),
      round,
      Math.ceil(Math.hypot(r1 - r0, y1 - y0) / STEP),
      material,
      more,
    )
  }
}
// A pipe, a cable or a strut along a line. The ends are closed.
export function tube(points, r, material, { along = 1, round = 10, part = 0 } = {}) {
  const long = points.slice(1).reduce((sum, p, i) => sum + Math.hypot(...add(p, points[i], -1)), 0)
  if (part !== 1) along = Math.max(along, Math.ceil(long / STEP))
  const thick = typeof r === 'function' ? r : () => r
  const line =
    points.length > 2
      ? spline(points)
      : (t) =>
          add(
            points[0].map((v) => v * (1 - t)),
            points[1],
            t,
          )
  const frames = []
  let side = [0, 0, 0]
  for (let i = 0; i <= along; i++) {
    const t = i / along
    const way = unit(add(line(Math.min(1, t + 1e-3)), line(Math.max(0, t - 1e-3)), -1))
    // Carry the side along the line, so the pipe never twists.
    side = i ? unit(add(side, way, -dot(side, way))) : unit(cross(way, Math.abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
    frames.push([line(t), side, cross(way, side), way])
  }
  const rings = frames.map(([middle, a, b], i) =>
    Array.from({ length: round }, (_, j) => {
      const angle = (j / round) * TAU
      const out = add(
        a.map((v) => v * Math.cos(angle)),
        b,
        Math.sin(angle),
      )
      return put(add(middle, out, thick(i / along)), out, material, part)
    }),
  )
  for (let i = 0; i < along; i++)
    for (let j = 0; j < round; j++) {
      const [a, b, c, d] = [rings[i][j], rings[i + 1][j], rings[i][(j + 1) % round], rings[i + 1][(j + 1) % round]]
      mesh.index.push(a, b, c, c, b, d)
    }
  for (const [frame, sign] of [
    [frames[0], -1],
    [frames.at(-1), 1],
  ])
    disc(
      frame[0],
      frame[3].map((v) => v * sign),
      thick(sign > 0 ? 1 : 0),
      material,
      { round, part },
    )
}
// A flat round plate: a cap, a lens, a rivet, or a dark hole.
export function disc(middle, normal, r, material, { round = 12, part = 0 } = {}) {
  const n = unit(normal)
  const a = unit(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
  const b = cross(n, a)
  const hub = put(middle, n, material, part)
  const rim = Array.from({ length: round }, (_, j) => {
    const angle = (j / round) * TAU
    return put(add(add(middle, a, r * Math.cos(angle)), b, r * Math.sin(angle)), n, material, part)
  })
  rim.forEach((id, j) => mesh.index.push(hub, id, rim[(j + 1) % round]))
}
// A box with bevelled edges, standing at an angle around the axis. Half sizes: across, up, outward.
export function box(middle, [w, h, d], angle, material, { part = 0, bevel = 0.006, lean = 0 } = {}) {
  const across = [-Math.sin(angle), 0, Math.cos(angle)]
  const out = [Math.cos(angle) * Math.cos(lean), Math.sin(lean), Math.sin(angle) * Math.cos(lean)]
  const axes = [across, cross(out, across), out]
  const half = [w, h, d]
  const place = (v) => axes.reduce((sum, axis, k) => add(sum, axis, v[k]), middle)
  const face = (corners, normal) => {
    const ids = corners.map((c) => put(place(c), add(place(normal), middle, -1), material, part))
    mesh.index.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3])
  }
  for (let k = 0; k < 3; k++)
    for (const s of [-1, 1]) {
      const [p, q] = [(k + 1) % 3, (k + 2) % 3]
      const corner = (a, b, inset, depth) => {
        const c = [0, 0, 0]
        c[k] = s * (half[k] - depth)
        c[p] = a * (half[p] - inset)
        c[q] = b * (half[q] - inset)
        return c
      }
      const n = [0, 0, 0]
      n[k] = s
      face([corner(-1, -1, bevel, 0), corner(1, -1, bevel, 0), corner(1, 1, bevel, 0), corner(-1, 1, bevel, 0)], n)
      const m = [...n]
      m[p] = 1
      for (const side of [-1, 1]) {
        m[p] = side
        const edge = (b, first) => {
          const c = corner(side, b, bevel, 0)
          if (!first) {
            c[k] = s * (half[k] - bevel)
            c[p] = side * half[p]
          }
          return c
        }
        face([edge(-1, true), edge(1, true), edge(1, false), edge(-1, false)], m)
      }
    }
}
// A flat band laid on a round surface: a line of [angle, height] marks, and the radius at a height.
export function band(line, width, radius, material, { along = 8, lift = 0.003, part = 0 } = {}) {
  const e = 1e-3
  sheet(
    (u, v) => {
      const [a, y] = line(u)
      const r = radius(y)
      const [a1, y1] = line(u + e)
      const [a0, y0] = line(u - e)
      const [x, z] = unit([(a1 - a0) * r, y1 - y0])
      const w = (v - 0.5) * width
      const height = y + x * w
      return at(a - (z * w) / r, radius(height) + lift, height)
    },
    along,
    1,
    material,
    { part },
  )
}
