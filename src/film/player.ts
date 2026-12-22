import { computed, ref, shallowRef } from 'vue'
import { acts, length, lines, shots, startOf, stops } from '../story/timeline.ts'

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

// The story plays by itself. At an act it stops until the viewer presses, anywhere.
export function createPlayer() {
  const time = ref(0)
  const still = ref(false)
  // The picture is dark while it cuts to another moment.
  const jumping = ref(false)
  const act = shallowRef<(typeof acts)[number]>()
  // How full the ring is.
  const charge = ref(0)
  const fired = ref(false)
  // Tests and stills hold a moment.
  let held = false
  let next = 0 // the first act still to come
  let rate = 0
  let cuts = 0

  function fire() {
    if (act.value) fired.value = true
  }
  function step(delta: number) {
    if (held || still.value) return
    if (act.value) {
      // The prompt is up a moment before the picture has come to rest.
      rate *= Math.exp(-delta * 5)
      time.value = Math.min(act.value.at, time.value + delta * rate)
      // One press is enough. The ring closes in under a second and the story goes on.
      if (!fired.value) return
      charge.value = Math.min(1, charge.value + delta / 0.88)
      if (charge.value < 1) return
      act.value = undefined
      fired.value = false
      next++
      return
    }
    rate += (1 - rate) * (1 - Math.exp(-delta * 5))
    time.value = Math.min(length, time.value + delta * rate)
    const coming = acts[next]
    if (!coming || time.value < coming.at - 0.25) return
    charge.value = 0
    act.value = coming
  }
  // Cuts to a moment.
  function set(to: number) {
    held = false
    act.value = undefined
    fired.value = false
    rate = charge.value = 0
    time.value = Math.max(0, Math.min(length, to))
    const coming = acts.findIndex((a) => a.at >= time.value - 0.005)
    next = coming < 0 ? acts.length : coming
  }
  // The same behind a short blink. A later cut takes over from one still on its way.
  async function cut(to: number, meanwhile?: () => void) {
    const mine = ++cuts
    jumping.value = true
    await wait(260)
    if (mine !== cuts) return
    meanwhile?.()
    set(to)
    await wait(120)
    if (mine === cuts) jumping.value = false
  }
  // Without one.
  function jump(to: number) {
    cuts++
    jumping.value = false
    set(to)
  }
  return {
    time,
    still,
    jumping,
    act,
    charge,
    fire,
    step,
    jump,
    cut,
    held: () => held,
    hold(at: number) {
      jump(at)
      held = true
    },
    // Waiting for a press, and for the picture to come to rest.
    waits: computed(() => !!act.value && !fired.value),
    rests: () => (!!act.value && !fired.value && rate < 0.1) || time.value >= length - 0.01,
    // To the act or world before or after this one.
    skip(way: 1 | -1) {
      const now = time.value
      void cut(
        (way < 0 ? stops.findLast((s) => s < now - 2.5) : stops.find((s) => s > now + 0.1)) ?? (way < 0 ? 0 : length),
      )
    },
    // To a chapter by its name, just before its first line.
    open(slug: string) {
      const shot = shots.find((s) => s.id === slug)
      if (!shot) return
      const from = startOf(shot.id)
      jump(from ? lines.find((l) => l.from > from && (l.title || !shot.card))!.from - 1 : 0)
    },
    // The last frame is the first one, so starting over needs no cut.
    again() {
      jump(0)
      next = 1
    },
  }
}
export type Player = ReturnType<typeof createPlayer>
