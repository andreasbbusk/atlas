import { type Gpu, texture } from 'vgpu'

// Fetch a map from public/maps and upload it, optionally with smaller levels for distant views.
// `gently` uploads a strip per frame, so arriving maps never stall the picture.
export async function loadMap(gpu: Gpu, file: string, levels = 1, gently = false) {
  const response = await fetch('/maps/' + file)
  if (!response.ok) throw new Error(`Could not load ${file}: ${response.status}`)
  // Decode off the main thread. Copying from an <img> decodes it again, synchronously.
  // Keep straight alpha so the ring's transparent edges keep their colour.
  const source = await createImageBitmap(await response.blob(), { premultiplyAlpha: 'none' })
  const { width, height } = source
  const strip = gently ? 256 : height
  let map: ReturnType<typeof texture> | undefined
  for (let y = 0; y < height; y += strip) {
    if (gently) await new Promise(requestAnimationFrame)
    if (gpu.disposed) {
      source.close()
      return
    }
    map ??= texture(gpu, {
      kind: '2d',
      size: [width, height],
      format: 'rgba8unorm',
      mipLevelCount: levels,
      usage: ['texture_binding', 'copy_dst', 'render_attachment'],
    })
    gpu.device.gpu.queue.copyExternalImageToTexture({ source, origin: [0, y] }, { texture: map.gpu, origin: [0, y] }, [
      width,
      Math.min(strip, height - y),
    ])
  }
  source.close()
  if (levels > 1) shrink(gpu.device.gpu, map!.gpu, levels)
  return map
}

const pipelines = new WeakMap<GPUDevice, GPURenderPipeline>()
// Fill each smaller level from the one above it, on the GPU: decoding every size stalls the page.
function shrink(device: GPUDevice, map: GPUTexture, levels: number) {
  let pipeline = pipelines.get(device)
  if (!pipeline) {
    const module = device.createShaderModule({
      code: `
        @group(0) @binding(0) var above: texture_2d<f32>;
        @group(0) @binding(1) var linear: sampler;
        struct Corner { @builtin(position) at: vec4f, @location(0) uv: vec2f }
        @vertex fn vs(@builtin(vertex_index) i: u32) -> Corner {
          let uv = vec2f(f32((i << 1) & 2), f32(i & 2));
          return Corner(vec4f(uv * vec2f(2, -2) + vec2f(-1, 1), 0, 1), uv);
        }
        @fragment fn fs(in: Corner) -> @location(0) vec4f { return textureSample(above, linear, in.uv); }`,
    })
    pipeline = device.createRenderPipeline({
      layout: 'auto',
      vertex: { module },
      fragment: { module, targets: [{ format: 'rgba8unorm' }] },
    })
    pipelines.set(device, pipeline)
  }
  const linear = device.createSampler({ minFilter: 'linear', magFilter: 'linear' })
  const encoder = device.createCommandEncoder()
  for (let level = 1; level < levels; level++) {
    const view = (baseMipLevel: number) => map.createView({ baseMipLevel, mipLevelCount: 1 })
    const pass = encoder.beginRenderPass({
      colorAttachments: [{ view: view(level), loadOp: 'clear', storeOp: 'store' }],
    })
    pass.setPipeline(pipeline)
    pass.setBindGroup(
      0,
      device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: view(level - 1) },
          { binding: 1, resource: linear },
        ],
      }),
    )
    pass.draw(3)
    pass.end()
  }
  device.queue.submit([encoder.finish()])
}
