<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { createScene } from '../core/scene'
import { bodies } from '../core/bodies'
import { flight, shots } from '../core/journey'

const emit = defineEmits<{ live: [boolean] }>()
const props = defineProps<{
  position: number
  paused: boolean
  reduced: boolean
  focused: boolean
}>()
const canvas = ref<HTMLCanvasElement>()
const rendered = ref<number>()
const index = computed(() => shots[Math.round(props.position)]!.body)
const fallback = computed(() =>
  props.focused
    ? [
        {
          body: index.value,
          x: 0.5,
          y: 0.5,
          radius: index.value === 6 ? 0.2 : 0.37,
        },
      ]
    : flight(props.position),
)
let scene: Awaited<ReturnType<typeof createScene>> | undefined
let raf = 0
let last = 0
let dirty = true
let disposed = false
const observer = new ResizeObserver(() => (dirty = true))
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
      dirty = !scene.render(props.position, props.paused ? 0 : delta)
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
  if (!navigator.gpu) return
  try {
    scene = await createScene(canvas.value!, fail)
    if (disposed) return stop()
    observer.observe(canvas.value!)
    scene.focus(props.focused, true)
    raf = requestAnimationFrame(draw)
  } catch (error) {
    fail(error)
  }
})
watch(
  () => props.position,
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
function drag(event: PointerEvent) {
  if (canvas.value?.hasPointerCapture(event.pointerId))
    scene?.render(
      props.position,
      0,
      event.movementX / canvas.value.clientWidth,
      event.movementY * 0.005,
    )
}
</script>

<template>
  <div class="planet" role="img" :aria-label="bodies[rendered ?? index]!.name">
    <template v-if="rendered === undefined">
      <img
        v-for="s of fallback"
        :key="s.body"
        :src="'/views/' + bodies[s.body]!.name + '.webp'"
        alt=""
        :style="{
          left: s.x * 100 + '%',
          top: s.y * 100 + '%',
          width:
            'calc(' +
            s.radius / (s.body === 6 ? 0.219 : 0.406) +
            ' * ' +
            (position < 1 ? '100vh' : 'min(100vh, 64.516vw)') +
            ')',
        }"
      />
    </template>
    <canvas
      ref="canvas"
      :style="{ visibility: rendered === undefined ? 'hidden' : 'visible' }"
      @pointerdown="canvas?.setPointerCapture($event.pointerId)"
      @pointermove="drag"
    />
  </div>
</template>
