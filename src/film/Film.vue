<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, watchEffect } from 'vue'
import SolarMap from '../map/SolarMap.vue'
import { createMap } from '../map/map.ts'
import { createRenderer } from '../render/renderer.ts'
import { frameAt } from '../story/scene.ts'
import { coverAt, length, lines, poseAt, shotAt, shots } from '../story/timeline.ts'
import ActButton from './ActButton.vue'
import Ending from './Ending.vue'
import Hints from './Hints.vue'
import Names from './Names.vue'
import PauseButton from './PauseButton.vue'
import Reader from './Reader.vue'
import Title from './Title.vue'
import Words from './Words.vue'
import { createAnswers } from './answers.ts'
import { backdropAt } from './backdrop.ts'
import { createGaze } from './gaze.ts'
import { type Label, nameLand, nameMap, nameWorlds, nameZones } from './labels.ts'
import { playerKeys } from './keys.ts'
import { createPlayer } from './player.ts'
import { createReader, overHead } from './reader.ts'
import { type Spot, place } from './screen.ts'

const emit = defineEmits<{ fail: [] }>()

const canvas = ref<HTMLCanvasElement>()
const ready = ref(false)
const player = createPlayer()
const { time, still, jumping, act, waits } = player
const gaze = createGaze()
const answers = createAnswers()
const { target } = answers
const reader = createReader()
const { reading, look } = reader

// The map opens from the ending, and closes back onto it.
const map = createMap()
const roaming = ref(false)
const chart = ref<InstanceType<typeof SolarMap>>()
// The very last frame belongs to the last shot.
const now = computed(() => Math.min(time.value, length - 0.001))
function roam() {
  map.enter(poseAt(now.value))
  roaming.value = true
}
const leave = () => player.cut(length, () => (roaming.value = false))

const shot = computed(() => shots[shotAt(now.value)]!)
const ended = computed(() => time.value > length - 5)
const line = computed(() =>
  ended.value || reading.value ? undefined : lines.find((l) => time.value >= l.from && time.value < l.to),
)
watchEffect(() => (document.title = `${roaming.value ? 'Map' : shot.value.title} · Atlas`))

// ---------------------------------------------------------------- the viewer's hand
const finger = ref<{ x: number; y: number; at?: number }>({ x: 0, y: 0 })
const view = ref<Spot>({ x: 0, y: 0 })
const own = (target: EventTarget | null) => (target as HTMLElement).closest('button, a, details')
function point({ clientX: x, clientY: y, target }: PointerEvent) {
  gaze.aim((x / innerWidth) * 2 - 1, (y / innerHeight) * 2 - 1)
  // On its way to a button the pointer aims at nothing.
  if (!own(target)) answers.point(x, y, elapsed)
}
function press(event: PointerEvent) {
  const button = own(event.target)
  if (roaming.value || reading.value || !act.value || event.button || (button && !button.matches('.act'))) return
  finger.value = { x: event.clientX, y: event.clientY, at: act.value.at }
  // A tap on the picture aims as well. The button fires where it already aims.
  point(event)
  if (!button) answers.tap()
  player.fire()
}
function lift({ pointerType }: PointerEvent) {
  if (pointerType !== 'touch') return
  gaze.aim(0, 0)
  answers.lift(elapsed)
}
// Whoever scrolls means: go on.
const push = ({ deltaY, ctrlKey }: WheelEvent) => void (deltaY > 8 && !ctrlKey && !reading.value && player.fire())
function again() {
  player.again()
  ;(document.activeElement as HTMLElement | null)?.blur()
}
const steer = playerKeys(player)
function keys(event: KeyboardEvent) {
  if (roaming.value) chart.value?.keys(event)
  else if (!reading.value) steer(event)
  else if (event.key === 'Escape') reader.close()
}

// ---------------------------------------------------------------- every frame
const labels = shallowRef<Label[]>([])
const notes = shallowRef<Label[]>([])
const earth = shallowRef<Spot>()
const offer = shallowRef<Spot>()
let renderer: Awaited<ReturnType<typeof createRenderer>> | undefined
let raf = 0
let last = 0
let elapsed = 0
let disposed = false
let settled: { frames: number; done: (value: unknown) => void } | undefined

function wander(delta: number) {
  map.step(delta)
  const frame = map.frame()
  labels.value = nameMap(frame.camera, frame.chart)
  return frame
}
function tell(delta: number) {
  player.step(delta)
  if (player.held()) gaze.reset(time.value)
  else gaze.step(delta, elapsed, player.rests(), coverAt(now.value), shot.value.ground === 'rings')
  reader.step(delta, !!act.value?.reads)
  const story = frameAt(now.value, gaze.rig())
  const frame = { ...story, camera: reader.camera(now.value, gaze.rig(), innerWidth / innerHeight) ?? story.camera }
  const { camera, zone } = frame
  const aims = waits.value ? act.value?.aims : undefined
  if (!player.held())
    answers.step(
      delta,
      elapsed,
      { camera, time: time.value, met: reading.value && look.value !== 'arm' },
      aims === 'laser',
    )
  if (aims === 'camera') view.value = { x: gaze.look[0], y: gaze.look[1] }
  labels.value = nameWorlds(camera, frame.chart, time.value)
  notes.value = [...nameZones(camera, zone), ...nameLand(camera, time.value)]
  earth.value = place('Earth', camera)
  offer.value = act.value?.reads && !reading.value ? overHead(camera, time.value) : undefined
  return player.held() ? frame : { ...frame, ...answers.given(), out: reader.out() }
}
function tick(at: number) {
  raf = requestAnimationFrame(tick)
  if (!renderer) return
  const delta = Math.min((at - last) / 1000, 0.05)
  last = at
  if (!still.value) elapsed += delta
  try {
    const shown = renderer.render({ ...(roaming.value ? wander(delta) : tell(delta)), elapsed })
    if (!shown) return
    ready.value = true
    if (settled && ++settled.frames > 3) settled.done(time.value)
  } catch (error) {
    fail(error)
  }
}
function fail(error: unknown) {
  if (disposed) return
  console.warn('The film cannot be shown', error)
  emit('fail')
}
function fromHash() {
  const slug = location.hash.slice(1)
  if (!slug) return
  history.replaceState(history.state, '', location.pathname + location.search)
  player.open(slug)
}
onMounted(async () => {
  addEventListener('keydown', keys)
  addEventListener('hashchange', fromHash)
  // Tests and stills jump to an exact moment and wait until it is on screen.
  Object.assign(window, {
    story(at: number, on = false) {
      if (on) player.jump(at)
      else player.hold(at)
      return new Promise((done) => (settled = { frames: 0, done }))
    },
  })
  fromHash()
  raf = requestAnimationFrame(tick)
  try {
    const made = await createRenderer(canvas.value!, fail)
    if (disposed) made.dispose()
    else renderer = made
  } catch (error) {
    fail(error)
  }
})
onUnmounted(() => {
  disposed = true
  cancelAnimationFrame(raf)
  removeEventListener('keydown', keys)
  removeEventListener('hashchange', fromHash)
  renderer?.dispose()
})
</script>

<template>
  <main
    class="stage"
    :class="[{ ready, jumping, waiting: act && !reading }, !roaming && { spoken: line, ...backdropAt(now) }]"
    @pointerdown="press"
    @pointermove="point"
    @pointerup="lift"
    @pointercancel="lift"
    @wheel.passive="push"
    @contextmenu="act && !reading && $event.preventDefault()"
  >
    <canvas ref="canvas" role="img" :aria-label="roaming ? 'The solar system' : shot.name" />
    <SolarMap v-if="roaming" ref="chart" :map="map" :labels="labels" @leave="leave" />
    <template v-else>
      <Title :shown="ready && time < 1.2" />
      <Hints :time="time" :act="act" :view="view" :film="canvas" :target="target" :earth="earth" />
      <Names :labels="labels" :notes="notes" />
      <Words :line="line" />
      <Ending :shown="ended" @roam="roam" @again="again" />
      <ActButton :act="ready && !reading ? act : undefined" :finger="finger" @fire="player.fire()" />
      <Reader :offer="offer" :reader="reader" />
      <PauseButton v-if="!reading" v-model="still" :told="time / length" />
    </template>
  </main>
</template>

<style scoped>
.stage {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: #000;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.waiting {
  cursor: pointer;
}
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 1.8s ease-out;
}
.ready canvas {
  opacity: 1;
  transition-duration: 0.9s;
}
.jumping canvas {
  opacity: 0;
  transition: opacity 0.25s;
}
/* Same place, other ink. */
.bright {
  --ink: #2b1c0b;
  --paper: #f8ecd4;
  --shade: 0 0 22px #f3dcb0cc, 0 0 2px #f3dcb066;
}

/* A graduated filter, as over any bright sky: down on a world it is too pale for light words. */
.stage::before {
  content: '';
  position: absolute;
  z-index: 1;
  inset: 0;
  background: radial-gradient(90vw 75vh at 0 38%, #1a0d04b8, #1a0d0400);
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.9s;
}
.dusty.grounded::before {
  background: linear-gradient(#1a0d04c4, #1a0d0466 26vh, #1a0d0400 52vh);
}
.hot::before {
  background: radial-gradient(64vw 52vh at 8vw 16vh, #4a1c04b0, #4a1c0400);
}
.icy::before {
  background: linear-gradient(#03060cd9, #03060c99 26vh, #03060c00 48vh);
}
.icy.spoken::before,
.dusty.spoken::before,
.hot.spoken::before {
  opacity: 1;
}
@media (aspect-ratio < 1.15) {
  .stage::before {
    display: none;
  }
  /* The shade under the words is dark here, whatever is behind it. */
  .bright {
    --ink: #f6f3ec;
    --paper: #0b1019;
    --shade: 0 0 2px #0007, 0 0 24px #0008;
  }
  .stage::after {
    content: '';
    position: absolute;
    inset: 55% 0 0;
    background: linear-gradient(#0000, #000c 50%);
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.6s;
  }
  .spoken::after {
    opacity: 1;
  }
}
</style>
