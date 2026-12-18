<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { createScene } from '../core/scene'
import { bodies, focusRadius, stillRadius } from '../core/bodies'
import {
  DESIGN_ASPECT,
  flight,
  moonAt,
  shots,
  still as storyStill,
  subject,
  viewScale,
} from '../core/journey'

const emit = defineEmits<{
  live: [boolean]
  explore: [number]
  rotate: [number, number]
  dblclick: []
}>()
const props = defineProps<{
  angle: number
  zoom: number
  aim: number[]
  selected: number
  worldOnLeft: boolean
  position: number
  cooling: number
  reveal: number
  paused: boolean
  reduced: boolean
  exploring: number | undefined
}>()
const focused = computed(() => props.exploring !== undefined)
const canvas = ref<HTMLCanvasElement>()
const rendered = ref<number>()
const index = computed(
  () => props.exploring ?? subject(shots[Math.round(props.position)]!),
)
const aspect = ref(window.innerWidth / window.innerHeight)
const centre = computed(() =>
  aspect.value < 1.15
    ? { x: 0.5, y: 0.32, size: Math.min(1, 0.51 / aspect.value) }
    : {
        x: props.worldOnLeft ? 0.34 : 0.66,
        y: 0.5,
        size: Math.min(1, 0.66 * aspect.value),
      },
)
const projected = computed(() => {
  if (focused.value) {
    const body = index.value
    return [
      {
        body,
        ...centre.value,
        radius: focusRadius(body) * centre.value.size * props.zoom,
      },
    ]
  }
  const marks = flight(props.position, props.cooling, aspect.value)
  const moon = moonAt(props.position, aspect.value)
  return moon.radius ? [...marks, moon] : marks
})
const still = (body: number) =>
  focused.value
    ? 'inspect/' + bodies[body]!.name + '-' + props.selected
    : (storyStill(Math.round(props.position), body, props.reveal) ??
      bodies[body]!.name)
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
      dirty = !scene.render({
        position: props.position,
        cooling: props.cooling,
        reveal: props.reveal,
        angle: props.angle,
        aim: props.aim,
        centre: centre.value,
        zoom: props.zoom,
        delta: props.paused ? 0 : delta,
      })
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
    scene.focus(props.exploring, true)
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
    () => props.aim,
    () => props.zoom,
  ],
  () => (dirty = true),
)
watch(
  () => props.exploring,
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
    (focused.value || !shots[Math.round(props.position)]!.locked),
)
const pointer = ref<PointerEvent>()
const target = computed(() => pointer.value && hitsBody(pointer.value))
const cursor = computed(() => {
  const event = pointer.value
  if (
    !event ||
    event.pointerType === 'touch' ||
    focused.value ||
    dragging.value ||
    target.value === undefined
  )
    return
  return { transform: `translate3d(${event.clientX}px,${event.clientY}px,0)` }
})
function hitsBody(event: PointerEvent) {
  const { width: w, height: h, top } = canvas.value!.getBoundingClientRect()
  const unit = focused.value
    ? Math.min(h, w)
    : h * viewScale(props.position, w / h)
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
  const { clientWidth, clientHeight } = canvas.value!
  if (focused.value) {
    emit(
      'rotate',
      dx / (Math.min(clientWidth, clientHeight) * props.zoom),
      (dy * 0.005) / props.zoom,
    )
  } else {
    scene?.rotate(
      dx / clientWidth,
      event.pointerType === 'touch' ? 0 : dy * 0.005,
    )
  }
  dirty = true
}
function release(event: PointerEvent) {
  if (press?.pointerId !== event.pointerId) return
  const id = hitsBody(event)
  if (
    event.type === 'pointerup' &&
    !focused.value &&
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
    <TransitionGroup v-if="rendered === undefined" name="still" :css="!reduced">
      <img
        v-for="s of projected"
        :key="focused ? still(s.body) : s.body"
        :class="{ inspected: focused }"
        :src="'/views/' + still(s.body) + '.webp'"
        alt=""
        :style="{
          filter:
            !focused && s.body === 3 && cooling
              ? `brightness(${1 + Math.abs(cooling) * 0.28}) saturate(${1 - cooling * 0.8})`
              : undefined,
          left: s.x * 100 + '%',
          top: s.y * 100 + '%',
          width:
            'calc(' +
            (focused ? centre.size * zoom : s.radius / stillRadius(s.body)) +
            ' * ' +
            (focused
              ? 'min(100vh, 100vw)'
              : position < 1
                ? '100vh'
                : `min(100vh, ${100 / DESIGN_ASPECT}vw)`) +
            ')',
        }"
      />
    </TransitionGroup>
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
