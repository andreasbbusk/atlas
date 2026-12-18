<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { createScene } from '../core/scene'
import { bodies } from '../core/bodies'
import { flight, moonAt, shots } from '../core/journey'

const emit = defineEmits<{ live: [boolean]; explore: [number]; dblclick: [] }>()
const props = defineProps<{
  angle: number
  zoom: number
  position: number
  cooling: number
  reveal: number
  paused: boolean
  reduced: boolean
  focused: boolean
}>()
const canvas = ref<HTMLCanvasElement>()
const rendered = ref<number>()
const index = computed(() => {
  const shot = shots[Math.round(props.position)]!
  return shot.moon ?? shot.body
})
const aspect = ref(window.innerWidth / window.innerHeight)
const projected = computed(() => {
  if (props.focused) {
    const body = index.value
    return [
      {
        body,
        x: 0.5,
        y: 0.5,
        radius: body >= 9 ? 0.32 : body === 6 ? 0.2 : 0.37,
      },
    ]
  }
  const marks = flight(props.position, props.cooling, aspect.value)
  const [x, y, radius] = moonAt(props.position, aspect.value)
  return radius
    ? [...marks, { body: props.position < 13.5 ? 9 : 10, x: x!, y: y!, radius }]
    : marks
})
function still(body: number) {
  const name = bodies[body]!.name
  const alternate = props.reveal >= 0.5
  const shot = Math.round(props.position)
  if (body === 1 && shot === 5) return 'Mercury-pole'
  if (body === 2 && shot === 6)
    return alternate ? 'Venus-radar' : 'Venus-clouds'
  if (body === 3 && shot === 8) return alternate ? 'Earth-heat' : 'Earth-night'
  if (body === 4 && shot === 10 && alternate) return 'Mars-ocean'
  if (body === 4 && shot === 11) return 'Mars-pole'
  if (body === 7 && shot === 17) return 'Uranus-night'
  return name
}
let scene: Awaited<ReturnType<typeof createScene>> | undefined
let raf = 0
let last = 0
let dirty = true
let disposed = false
const observer = new ResizeObserver(() => {
  aspect.value = canvas.value!.clientWidth / canvas.value!.clientHeight
  dirty = true
})
function stop() {
  cancelAnimationFrame(raf)
  scene?.dispose()
  scene = undefined
}
function fail(error: unknown) {
  console.warn('Using still planet views', error)
  emit('live', false)
  rendered.value = undefined
  stop()
}
function draw(time: number) {
  if (!scene) return
  const delta = Math.min((time - last) / 1000, 0.05)
  last = time
  try {
    if (dirty || !props.paused || scene.moving) {
      dirty = !scene.render(
        props.position,
        props.cooling,
        props.reveal,
        props.paused ? 0 : delta,
        props.angle,
      )
      if (!dirty) {
        if (rendered.value === undefined) emit('live', true)
        rendered.value = index.value
      }
    }
    raf = requestAnimationFrame(draw)
  } catch (error) {
    fail(error)
  }
}
onMounted(async () => {
  observer.observe(canvas.value!)
  if (!navigator.gpu) return
  try {
    scene = await createScene(canvas.value!, fail)
    if (disposed) return stop()
    scene.focus(props.focused, true)
    raf = requestAnimationFrame(draw)
  } catch (error) {
    fail(error)
  }
})
watch(
  [
    () => props.position,
    () => props.cooling,
    () => props.reveal,
    () => props.angle,
  ],
  () => (dirty = true),
)
watch(
  () => props.focused,
  (value) => {
    scene?.focus(value, props.reduced)
    dirty = true
  },
)
onUnmounted(() => {
  disposed = true
  observer.disconnect()
  stop()
})
let press: PointerEvent | undefined
const dragging = ref(false)
const rotatable = computed(
  () =>
    rendered.value !== undefined &&
    (props.focused || ![1, 8].includes(Math.round(props.position))),
)
const pointer = ref<PointerEvent>()
const target = computed(() => pointer.value && hitsBody(pointer.value))
const cursor = computed(() => {
  const event = pointer.value
  if (
    !event ||
    event.pointerType === 'touch' ||
    props.focused ||
    dragging.value ||
    target.value === undefined
  )
    return
  return { transform: `translate3d(${event.clientX}px,${event.clientY}px,0)` }
})
function hitsBody(event: PointerEvent) {
  const { width: w, height: h, top } = canvas.value!.getBoundingClientRect()
  const scale = Math.min(1, w / h / 1.55)
  const unit = props.focused
    ? Math.min(h, w)
    : h * (1 - Math.min(1, props.position) * (1 - scale))
  const hit = (x: number, y: number, radius: number) =>
    Math.hypot(event.clientX - x * w, event.clientY - top - y * h) <
    radius * unit
  return projected.value.find((s) => hit(s.x, s.y, s.radius))?.body
}
function startDrag(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0 || hitsBody(event) === undefined)
    return
  press = event
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}
function drag(event: PointerEvent) {
  if (!event.isPrimary) return
  pointer.value = event
  if (press?.pointerId !== event.pointerId) return
  const dx = event.clientX - press.clientX
  const dy = event.clientY - press.clientY
  if (!dragging.value && Math.hypot(dx, dy) < 6) return
  dragging.value = true
  press = event
  if (!rotatable.value) return
  scene?.render(
    props.position,
    props.cooling,
    props.reveal,
    0,
    props.angle,
    dx / canvas.value!.clientWidth,
    props.focused || event.pointerType !== 'touch' ? dy * 0.005 : 0,
  )
}
function release(event: PointerEvent) {
  if (press?.pointerId !== event.pointerId) return
  const id = hitsBody(event)
  if (
    event.type === 'pointerup' &&
    !props.focused &&
    !dragging.value &&
    id !== undefined &&
    id === hitsBody(press)
  )
    emit('explore', id)
  press = undefined
  dragging.value = false
}
</script>

<template>
  <div
    class="planet"
    @dblclick="$emit('dblclick')"
    role="img"
    :aria-label="bodies[rendered ?? index]!.name"
    :class="{
      aiming: cursor,
      hovering: focused && rotatable && target !== undefined,
      dragging,
      focused,
    }"
    @pointerdown="startDrag"
    @pointermove="drag"
    @pointerup="release"
    @lostpointercapture="release"
    @pointerleave="pointer = undefined"
  >
    <template v-if="rendered === undefined">
      <img
        v-for="s of projected"
        :key="s.body"
        :src="'/views/' + still(s.body) + '.webp'"
        alt=""
        :style="{
          scale: focused ? zoom : 1,
          filter:
            s.body === 3 && cooling
              ? `brightness(${1 + Math.abs(cooling) * 0.28}) saturate(${1 - cooling * 0.8})`
              : undefined,
          left: s.x * 100 + '%',
          top: s.y * 100 + '%',
          width:
            'calc(' +
            s.radius / (s.body >= 9 ? 0.32 : s.body === 6 ? 0.219 : 0.406) +
            ' * ' +
            (focused
              ? 'min(100vh, 100vw)'
              : position < 1
                ? '100vh'
                : 'min(100vh, 64.516vw)') +
            ')',
        }"
      />
    </template>
    <canvas
      ref="canvas"
      :style="{ visibility: rendered === undefined ? 'hidden' : 'visible' }"
    />
  </div>
  <div v-if="cursor" class="sight" :style="cursor" aria-hidden="true">
    <span :class="{ flip: pointer!.clientX > canvas!.clientWidth - 120 }"
      >Explore</span
    >
  </div>
</template>
