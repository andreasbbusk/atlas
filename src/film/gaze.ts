import type { Rig } from '../story/camera.ts'

// While the story waits, the pointer looks around and the camera breathes. While it plays, the
// camera is the story's own.
export function createGaze() {
  let aim: [number, number] = [0, 0]
  let free = 0
  const look: [number, number] = [0, 0]
  let rig: Rig = { yaw: 0, pitch: 0, beat: 0 }
  return {
    // Where the pointer has settled, from -1 to 1 across the screen.
    look,
    rig: () => rig,
    aim: (x: number, y: number) => void (aim = [x, y]),
    reset(beat: number) {
      free = 0
      rig = { yaw: 0, pitch: 0, beat }
    },
    // `cover` is how much of the picture is ground.
    step(delta: number, elapsed: number, waits: boolean, cover: number, ice: boolean) {
      // Among the ice there is something to see on every side, so there the viewer may always look around.
      if (ice && cover > 0.9) waits = true
      const wide = 0.045 + (ice ? 0.4 : 0.06) * cover
      const ease = 1 - Math.exp(-delta * 1.7)
      for (const k of [0, 1] as const) look[k] += (aim[k] - look[k]) * ease
      free += ((waits ? 1 : 0) - free) * (1 - Math.exp(-delta * (waits ? 1.2 : 3)))
      if (!waits && free < 0.002) free = 0
      const pitch = (look[1] * wide + 0.004 * Math.sin(elapsed * 0.19)) * 0.6
      rig = {
        yaw: free * (look[0] * wide + 0.006 * Math.sin(elapsed * 0.13)),
        // Close to the ground there is no room below.
        pitch: free * (cover && !ice ? Math.max(-0.012, pitch) : pitch),
        beat: elapsed,
      }
    },
  }
}
