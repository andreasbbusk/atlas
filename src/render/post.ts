import { type Frame, type Surface, type Target, type Gpu, effect, target } from 'vgpu'
import { HDR, type Sampler } from './targets.ts'
import blurShader from './shaders/post/blur.wgsl'
import gradeShader from './shaders/post/grade.wgsl'

// Bloom, a wider halo, then the tone curve and grain.
export function createPost(gpu: Gpu, first: Target, clamped: Sampler) {
  const [near, nearH, bloom, far, farH, halo] = Array.from({ length: 6 }, () => target(gpu, HDR)) as [
    Target,
    Target,
    Target,
    Target,
    Target,
    Target,
  ]
  // Each pass reads one target and writes the next. Steps are in screen heights.
  const chain = (
    [
      [first, near, 0, 0.0011, 0.95, 0.34],
      [near, nearH, 0.0026, 0, 0, 0.34],
      [nearH, bloom, 0, 0.0026, 0, 0.34],
      [bloom, far, 0, 0.007, 0, 0.1],
      [far, farH, 0.017, 0, 0, 0.1],
      [farH, halo, 0, 0.017, 0, 0.1],
    ] as const
  ).map(([source, to, x, y, threshold, share]) => ({
    to,
    share,
    step: [x, y] as const,
    pass: effect(gpu, blurShader, { set: { source, clamped, params: { step: [0, 0], threshold } } }),
  }))
  const grade = effect(gpu, gradeShader, {
    set: { scene: first, bloom, halo, clamped, params: { aspect: 1, elapsed: 0, flash: 0 } },
  })
  return {
    resize(size: (share: number) => [number, number], aspect: number) {
      for (const { to, share, step, pass } of chain) {
        to.resize(size(share))
        pass.set({ params: { step: [step[0] / aspect, step[1]] } })
      }
    },
    set(print: Target, params: { aspect: number; elapsed: number; flash: number }) {
      chain[0]!.pass.set({ source: print })
      grade.set({ scene: print, params })
    },
    draw(f: Frame, output: Surface) {
      for (const { to, pass } of chain) f.pass(to, pass)
      f.pass(output, grade)
    },
  }
}
