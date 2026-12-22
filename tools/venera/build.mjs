import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { antenna, brake } from './crown.mjs'
import { instruments } from './instruments.mjs'
import { lander } from './lander.mjs'
import { mesh } from './mesh.mjs'
import { parachute } from './parachute.mjs'
import { shade } from './shade.mjs'

// node tools/venera/build.mjs: builds Venera 13 and writes public/models/venera.bin.gz, in the
// layout src/render/model.ts reads.
lander()
brake()
antenna()
instruments()
parachute(1.92)
shade()

const { position, normal, paint, matter, part, index } = mesh
const scale = position.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
const bytes = new ArrayBuffer(12 + part.length * 24 + index.length * 4)
const view = new DataView(bytes)
view.setUint32(0, part.length, true)
view.setUint32(4, index.length, true)
view.setFloat32(8, scale, true)
// A white spot of the paint the two machines share.
const WHITE = Math.round(0.875 * 65535)
for (let i = 0; i < part.length; i++) {
  const start = 12 + i * 24
  for (let k = 0; k < 3; k++) {
    view.setInt16(start + k * 2, Math.round((position[i * 3 + k] / scale) * 32767), true)
    view.setInt8(start + 8 + k, Math.round(normal[i * 3 + k] * 127))
    view.setUint8(start + 16 + k, Math.round(Math.sqrt(Math.min(1, paint[i * 3 + k])) * 255))
  }
  view.setInt16(start + 6, part[i], true)
  view.setUint16(start + 12, WHITE, true)
  view.setUint16(start + 14, WHITE, true)
  for (let k = 0; k < 4; k++) view.setUint8(start + 20 + k, Math.round(matter[i * 4 + k] * 255))
}
new Uint32Array(bytes, 12 + part.length * 24).set(index)
const packed = gzipSync(new Uint8Array(bytes), { level: 9 })
writeFileSync(new URL('../../public/models/venera.bin.gz', import.meta.url), packed)
console.log(`${part.length} corners, ${index.length / 3} triangles, ${packed.length >> 10} KB`)
