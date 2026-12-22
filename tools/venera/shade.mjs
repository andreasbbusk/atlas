import { cross, mesh, add, unit } from './mesh.mjs'

// How much of the sky each corner of the mesh sees, worked out once. The parachute is left out.
const RAYS = 96
const FAR = 0.7

function tree(triangles, boxes) {
  if (triangles.length <= 4) return { triangles, box: around(triangles, boxes) }
  const box = around(triangles, boxes)
  const k = [0, 1, 2].reduce((m, i) => (box[1][i] - box[0][i] > box[1][m] - box[0][m] ? i : m), 0)
  const middle = (t) => boxes[t][0][k] + boxes[t][1][k]
  const sorted = triangles.toSorted((a, b) => middle(a) - middle(b))
  const half = sorted.length >> 1
  return { box, a: tree(sorted.slice(0, half), boxes), b: tree(sorted.slice(half), boxes) }
}
function around(triangles, boxes) {
  const [low, high] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ]
  for (const t of triangles)
    for (let k = 0; k < 3; k++) {
      low[k] = Math.min(low[k], boxes[t][0][k])
      high[k] = Math.max(high[k], boxes[t][1][k])
    }
  return [low, high]
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
function meets(eye, way, [p, e1, e2]) {
  const h = cross(way, e2)
  const det = dot(e1, h)
  if (Math.abs(det) < 1e-12) return false
  const s = add(eye, p, -1)
  const u = dot(s, h) / det
  if (u < 0 || u > 1) return false
  const q = cross(s, e1)
  const v = dot(way, q) / det
  if (v < 0 || u + v > 1) return false
  const t = dot(e2, q) / det
  return t > 1e-4 && t < FAR
}
function blocked(node, corners, eye, way) {
  let [near, far] = [0, FAR]
  for (let k = 0; k < 3; k++) {
    const [a, b] = [(node.box[0][k] - eye[k]) / way[k], (node.box[1][k] - eye[k]) / way[k]]
    near = Math.max(near, Math.min(a, b))
    far = Math.min(far, Math.max(a, b))
  }
  if (near > far) return false
  if (node.triangles) return node.triangles.some((t) => meets(eye, way, corners[t]))
  return blocked(node.a, corners, eye, way) || blocked(node.b, corners, eye, way)
}

export function shade() {
  const { position, normal, index, part, matter } = mesh
  const point = (i) => position.slice(i * 3, i * 3 + 3)
  const [corners, boxes] = [[], []]
  for (let i = 0; i < index.length; i += 3) {
    if (part[index[i]] === 1) continue
    const [a, b, c] = [point(index[i]), point(index[i + 1]), point(index[i + 2])]
    corners.push([a, add(b, a, -1), add(c, a, -1)])
    boxes.push([a.map((v, k) => Math.min(v, b[k], c[k]) - 1e-6), a.map((v, k) => Math.max(v, b[k], c[k]) + 1e-6)])
  }
  const root = tree([...corners.keys()], boxes)
  // Evenly spread over half a sphere, more of them straight out.
  const rays = Array.from({ length: RAYS }, (_, i) => {
    const [r, a] = [Math.sqrt((i + 0.5) / RAYS), i * 2.399963]
    return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - (i + 0.5) / RAYS)]
  })
  const seen = new Map()
  for (let i = 0; i < part.length; i++) {
    if (part[i] === 1) continue
    const n = normal.slice(i * 3, i * 3 + 3)
    const key = [...point(i), ...n].map((v) => v.toFixed(4)).join()
    if (!seen.has(key)) {
      // Thin parts have no inside: the open side counts.
      const open = [1, -1].map((s) => {
        const out = n.map((v) => v * s)
        const a = unit(cross(out, Math.abs(out[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
        const b = cross(out, a)
        const eye = add(point(i), out, 0.0015)
        const free = rays.filter(([x, y, z]) => {
          const way = [0, 1, 2].map((k) => a[k] * x + b[k] * y + out[k] * z + 1e-9)
          return !blocked(root, corners, eye, way)
        })
        return free.length / RAYS
      })
      seen.set(key, Math.max(...open))
    }
    matter[i * 4 + 2] = seen.get(key)
  }
}
