import { type Gpu, geometry } from 'vgpu'

// Models in public/models: vertices of 24 bytes and their triangles, packed and zipped.
async function fetchModel(name: string) {
  const response = await fetch(`/models/${name}.bin.gz`)
  if (!response.ok) throw new Error(`Could not load ${name}: ${response.status}`)
  const bytes = await response.arrayBuffer()
  // Some servers unzip on the way. The first two bytes tell.
  const [a, b] = new Uint8Array(bytes)
  if (a !== 0x1f || b !== 0x8b) return bytes
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
function unpack(gpu: Gpu, bytes: ArrayBuffer, start = 0, places?: Float32Array<ArrayBuffer>) {
  const [vertices, indices] = new Uint32Array(bytes, start, 2) as unknown as [number, number]
  const [scale] = new Float32Array(bytes, start + 8, 1)
  const [first, second] = [start + 12, start + 12 + vertices * 24]
  return {
    scale: scale!,
    end: second + indices * 4,
    shape: geometry(gpu, {
      buffers: [
        {
          data: new Uint8Array(bytes, first, vertices * 24),
          stride: 24,
          attributes: {
            position: { format: 'snorm16x4', offset: 0 }, // w is the part
            normal: { format: 'snorm8x4', offset: 8 },
            uv: { format: 'unorm16x2', offset: 12 },
            paint: { format: 'unorm8x4', offset: 16 },
            matter: { format: 'unorm8x4', offset: 20 }, // roughness, metal
          },
        },
        ...(places
          ? [
              {
                data: places,
                stride: 32,
                stepMode: 'instance' as const,
                attributes: {
                  place: { format: 'float32x4', offset: 0 },
                  turn: { format: 'float32x4', offset: 16 },
                } as const,
              },
            ]
          : []),
      ],
      ...(places && { instanceCount: places.length / 8 }),
      indices: new Uint32Array(bytes, second, indices),
    }),
  }
}
export const loadModel = async (gpu: Gpu, name: string) => unpack(gpu, await fetchModel(name))
// Several in one file, each drawn at many places. `places` holds eight numbers for each copy, in
// shares of the model's own size.
export async function loadModels(gpu: Gpu, name: string, places: Float32Array<ArrayBuffer>[]) {
  const bytes = await fetchModel(name)
  let start = 0
  return places.map((list) => {
    const model = unpack(gpu, bytes, start, list)
    start = model.end
    return model
  })
}
