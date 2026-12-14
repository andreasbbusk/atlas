<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import Scene from './components/Scene.vue'
import { bodies } from './core/bodies'
import { end, shots, slug } from './core/journey'

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const paused = ref(reduced)
const focused = ref(false)
const live = ref(false)

const position = ref(0)
const step = 1150
const threshold = 0.23
let anchor = 0
let settleTimer: number
let wheelDistance = 0
let flying = false
let quietUntil = 0
const chapter = computed(() => Math.round(position.value))
const shot = computed(() => shots[chapter.value]!)
const index = computed(() => shot.value.body)
const body = computed(() => bodies[index.value]!)
const camera = computed(() =>
  reduced || focused.value ? chapter.value : position.value,
)
const fade = computed(() =>
  reduced
    ? 1
    : Math.max(
        0,
        Math.min(
          1,
          (0.34 - Math.abs(position.value - chapter.value)) /
            (0.34 - threshold),
        ),
      ),
)
let lenis: Lenis
watch(
  shot,
  (s) => {
    document.title = s.title + ' · Atlas'
  },
  { immediate: true },
)

function update(scroll: number) {
  position.value = Math.min(end, Math.max(0, scroll / step))
  const hash = '#' + slug(chapter.value)
  if (location.hash !== hash) history.replaceState(null, '', hash)
}
function select(i: number, immediate = false) {
  clearTimeout(settleTimer)
  const target = Math.max(0, Math.min(end, i))
  wheelDistance = 0
  flying = !immediate && !reduced && target !== anchor
  anchor = target
  lenis.scrollTo(target * step, {
    immediate: reduced || immediate,
    programmatic: false,
    duration: Math.abs(target - position.value) < threshold ? 0.36 : 1.05,
    onComplete: () => (flying = false),
    easing: (t) => t * t * (3 - 2 * t),
  })
}
function settleAfterInput() {
  clearTimeout(settleTimer)
  settleTimer = window.setTimeout(() => {
    const distance = lenis.targetScroll / step - anchor
    select(anchor + (Math.abs(distance) >= threshold ? Math.sign(distance) : 0))
  }, 140)
}
function toggleFocus() {
  select(chapter.value, true)
  focused.value = !focused.value
}
function fromHash() {
  const i = shots.findIndex((_, k) => '#' + slug(k) === location.hash)
  select(Math.max(0, i), true)
  update(window.scrollY)
}
function keys(e: KeyboardEvent) {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key.toLowerCase() === 'f' && !e.repeat) toggleFocus()
  if (e.key === 'Escape') focused.value = false
  const targets: Record<string, number> = {
    ArrowDown: chapter.value + 1,
    ArrowRight: chapter.value + 1,
    ArrowUp: chapter.value - 1,
    ArrowLeft: chapter.value - 1,
    Home: 0,
    End: end,
  }
  const i = targets[e.key]
  if (i !== undefined) {
    e.preventDefault()
    select(i, true)
  }
}
onMounted(() => {
  lenis = new Lenis({
    autoRaf: true,
    wheelMultiplier: 0.86,
    virtualScroll({ event, deltaY }) {
      if (!(event instanceof WheelEvent) || event.ctrlKey || !deltaY) return true
      if (event.cancelable) event.preventDefault()

      // Momentum can outlast the flight. Require a quiet wheel before rearming.
      const now = performance.now()
      if (flying || now < quietUntil) {
        quietUntil = now + 220
        return false
      }
      wheelDistance += deltaY
      if (Math.abs(wheelDistance) >= threshold * step) {
        quietUntil = now + 220
        select(anchor + Math.sign(wheelDistance))
      } else {
        if (!reduced)
          lenis.scrollTo(anchor * step + wheelDistance, {
            programmatic: false,
            lerp: 0.063,
          })
        settleAfterInput()
      }
      return false
    },
  })
  lenis.on('scroll', ({ scroll, isScrolling }: Lenis) => {
    update(scroll)
    if (isScrolling === 'native') settleAfterInput()
  })
  fromHash()
  window.addEventListener('keydown', keys)
  window.addEventListener('hashchange', fromHash)
})
onUnmounted(() => {
  clearTimeout(settleTimer)
  lenis.destroy()
  window.removeEventListener('keydown', keys)
  window.removeEventListener('hashchange', fromHash)
})
</script>
<template>
  <main
    :style="{ height: 'calc(100dvh + ' + step * end + 'px)' }"
    aria-label="The Goldilocks Paradox"
  >
    <div class="stage">
      <div
        class="sky"
        :class="{ paused }"
        :style="{
          transform:
            'translate3d(' +
            -camera * 0.74 +
            'vw,' +
            Math.sin(camera * 0.8) * 4 +
            'vh,0)',
        }"
      />
      <Scene
        @dblclick="toggleFocus"
        @live="live = $event"
        :position="camera"
        :paused
        :focused
        :reduced
      />
      <div class="shade" />
      <div
        v-if="!focused && chapter > 0 && chapter !== end"
        class="scrim"
        :class="{ reverse: shot.x < 0.5 }"
        :style="{ opacity: fade }"
      />
      <article
        v-if="!focused"
        aria-live="polite"
        aria-atomic="true"
        :class="{
          right: shot.x < 0.5,
          opening: chapter === 0,
          closing: chapter === end,
        }"
        :style="{ opacity: fade }"
      >
        <h1>{{ shot.title }}</h1>
        <p>{{ shot.text }}</p>
        <button
          class="restart"
          v-if="chapter === end && fade > 0"
          @click="select(0, true)"
        >
          Return to the beginning
        </button>
      </article>
    </div>
  </main>
  <div class="controls">
    <button
      v-if="live"
      class="playback"
      :aria-label="paused ? 'Resume rotation' : 'Pause rotation'"
      :title="paused ? 'Resume rotation' : 'Pause rotation'"
      @click="paused = !paused"
    >
      <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path :d="paused ? 'M5 3L17 10L5 17Z' : 'M5 4h3v12H5zM12 4h3v12h-3z'" />
      </svg>
    </button>
    <button v-if="focused" @click="focused = false">Back to story</button>
  </div>
  <div v-if="focused" class="facts">
    <h2>{{ body.name }}</h2>
    {{ body.type }} · {{ body.diameter }} km across<span v-if="index">
      · {{ body.year }} per orbit</span
    >
  </div>
  <button
    v-else-if="chapter === 0 && fade > 0"
    class="hint"
    :style="{ opacity: fade }"
    @click="select(1)"
  >
    Scroll
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2v19m-7-7 7 7 7-7" />
    </svg>
  </button>
  <footer
    v-if="chapter === end && !focused && fade > 0"
    :style="{ opacity: fade }"
  >
    Moon maps by
    <a
      href="https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m"
      >USGS</a
    >
    and
    <a href="https://science.nasa.gov/photojournal/map-of-enceladus/"
      >NASA/JPL/SSI</a
    >
    · Other maps by
    <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a>
    (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)
  </footer>
</template>
