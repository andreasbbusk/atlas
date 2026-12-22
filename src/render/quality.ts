export type Kind = 'space' | 'ground'
const LEAST = 0.32

// What share of the screen's pixels to draw per frame. The history pass fills in the rest over time.
// Trades resolution for motion on slower machines, one notch at a time, and takes it back when that
// buys nothing: a display running at 30 Hz is not a slow machine.
export function createQuality() {
  const share: Record<Kind, number> = { space: 0.6, ground: 0.45 }
  let slow = 0
  let last = 0
  let mean = 0
  let trial: { kind: Kind; before: number; share: number; frames: number } | undefined
  return {
    share,
    pace(now: number, kind: Kind) {
      const gap = now - last
      last = now
      if (gap > 200) return
      mean += (gap - mean) * 0.08
      if (trial && trial.kind === kind && ++trial.frames > 50) {
        if (mean > trial.before * 0.9) {
          share[kind] = trial.share
          slow = -600
        }
        trial = undefined
      }
      slow = Math.min(0, slow + 1) || Math.max(0, slow + (gap > 19 ? 1 : -0.6))
      if (!trial && slow > 40 && share[kind] * 0.85 > LEAST) {
        trial = { kind, before: mean, share: share[kind], frames: 0 }
        share[kind] *= 0.85
        slow = 0
      }
    },
  }
}
