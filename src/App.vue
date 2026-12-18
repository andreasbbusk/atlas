<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import Scene from './components/Scene.vue'
import { bodies } from './core/bodies'
import { end, passages, shots, slug, storyAt } from './core/journey'

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const paused = ref(reduced)
const exploring = ref<number>()
const focused = computed(() => exploring.value !== undefined)
const angle = ref(-60)
const zoom = ref(1)
const dialName = computed(() =>
  exploring.value === 0 ? 'Solar eclipse' : 'Sunlight',
)
const reading = computed(() => {
  if (exploring.value !== 0) return lit.value + '% illuminated'
  if (Math.abs(angle.value) >= 175) return 'Clear'
  if (angle.value === 0) return 'Totality'
  return angle.value < 0 ? 'Ingress' : 'Egress'
})
const lit = computed(() =>
  Math.round(50 * (1 + Math.cos((angle.value * Math.PI) / 180))),
)
const live = ref(false)

const position = ref(0)
const step = 1150
const chapter = computed(() => Math.round(position.value))
const passage = computed(() => passages[chapter.value]!)
const shot = computed(() => shots[passage.value.chapter]!)
const lines = computed(() =>
  passages.filter((p) => p.chapter === passage.value.chapter),
)
const featured = computed(() => shot.value.moon ?? shot.value.body)
const body = computed(() => bodies[exploring.value ?? featured.value]!)
const view = computed(() =>
  storyAt(reduced || focused.value ? chapter.value : position.value),
)
const distance = computed(() => 1 + view.value.cooling * 0.2)
const offset = computed(() => Math.abs(position.value - chapter.value))
const sameShot = computed(
  () =>
    passages[chapter.value + Math.sign(position.value - chapter.value)]
      ?.chapter === passage.value.chapter,
)
const fade = computed(() => {
  if (reduced || focused.value || sameShot.value) return 1
  // Clear the reading column before a close-up crosses the frame.
  const camera = view.value.camera
  const pan = [2, 6, 8, 10].includes(Math.floor(camera))
  const handoff = camera < 2 || (camera > 7 && camera < 8)
  const clearAt = pan ? 0.235 : handoff ? 0.38 : 0.5
  return Math.max(
    0,
    Math.min(1, (clearAt - offset.value) / (pan ? 0.13 : 0.18)),
  )
})
const textFade = computed(() =>
  reduced || !sameShot.value ? 1 : Math.min(1, (0.5 - offset.value) / 0.16),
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
}
function select(i: number, immediate = false) {
  const target = Math.max(0, Math.min(end, i))
  lenis.scrollTo(target * step, {
    immediate: reduced || immediate,
    duration: 1.05,
    easing: (t) => t * t * (3 - 2 * t),
  })
}
function explore(id = featured.value) {
  if (focused.value) return
  lenis.stop()
  angle.value = id === 0 ? -135 : -60
  zoom.value = 1
  exploring.value = id
}
function leave() {
  exploring.value = undefined
  lenis.start()
}
function toggleFocus() {
  if (focused.value) leave()
  else explore()
}
const camera = computed(() => {
  if (!focused.value || exploring.value === featured.value)
    return view.value.camera
  return shots.findIndex((s) => (s.moon ?? s.body) === exploring.value)
})
function fromHash() {
  if (focused.value) leave()
  const i = passages.findIndex(
    ({ chapter }) => '#' + slug(chapter) === location.hash,
  )
  if (i >= 0)
    history.replaceState(history.state, '', location.pathname + location.search)
  select(Math.max(0, i), true)
  update(window.scrollY)
}
function keys(e: KeyboardEvent) {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key.toLowerCase() === 'f' && !e.repeat) toggleFocus()
  if (e.key === 'Escape') leave()
  if (focused.value || e.target instanceof HTMLInputElement) return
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
    virtualScroll({ event, deltaY }) {
      if (!(event instanceof WheelEvent) || event.ctrlKey || !deltaY)
        return true
      if (event.cancelable) event.preventDefault()
      // Limit queued travel, discarding momentum as soon as direction changes.
      const pending = lenis.targetScroll - lenis.scroll
      const direction = Math.sign(deltaY)
      const ahead = Math.max(0, pending * direction)
      const travel = Math.min(step * 0.36, ahead + Math.abs(deltaY))
      lenis.scrollTo(lenis.scroll + direction * travel, {
        programmatic: false,
        lerp: 0.095,
      })
      return false
    },
  })
  lenis.on('scroll', ({ scroll }: Lenis) => update(scroll))
  fromHash()
  window.addEventListener('keydown', keys)
  window.addEventListener('hashchange', fromHash)
})
onUnmounted(() => {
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
            -view.camera * 0.22 +
            'vw,' +
            Math.sin(view.camera * 0.8) * 0.8 +
            'vh,0)',
        }"
      />
      <Scene
        @dblclick="explore()"
        @explore="explore"
        :angle
        :zoom
        @live="live = $event"
        :position="camera"
        :cooling="view.cooling"
        :reveal="view.reveal"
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
        <div v-if="lines.length > 1" class="story-copy">
          <p
            v-for="line in lines"
            :key="line.text"
            :aria-hidden="line !== passage"
            :style="{ opacity: line === passage ? textFade : 0 }"
          >
            {{ line.text }}
          </p>
        </div>
        <p v-else>{{ shot.text }}</p>
        <div v-if="passage.chapter === 1" class="distance" aria-live="off">
          {{ distance.toFixed(2) }} AU <span />
          {{ Math.round(100 / distance ** 2) }}% of today’s sunlight
        </div>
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
  <div class="controls" :class="{ inspecting: focused }">
    <button class="explore" @click="toggleFocus">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        aria-hidden="true"
      >
        <path v-if="focused" d="M21 12H3m8-8-8 8 8 8" />
        <g v-else>
          <circle cx="10" cy="10" r="7" />
          <path d="M15 15l6 6M6.5 10h7M10 6.5v7" />
        </g>
      </svg>
      {{ focused ? 'Back to story' : 'Explore ' + body.name }}
    </button>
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
  </div>
  <template v-if="focused">
    <div class="facts">
      <h2>{{ body.name }}</h2>
      {{ body.type }} · {{ body.diameter }} km across
      <div v-if="body.year">{{ body.year }} per orbit</div>
    </div>
    <label class="dial">
      <template v-if="live">
        {{ dialName }} <output>{{ reading }}</output>
        <input
          v-model.number="angle"
          type="range"
          min="-180"
          max="180"
          :aria-label="dialName"
          :aria-valuetext="reading + ', ' + angle + ' degrees'"
        />
      </template>
      <template v-else>
        Zoom <output>{{ zoom.toFixed(1) }}×</output>
        <input
          v-model.number="zoom"
          type="range"
          min="1"
          max="3"
          step="0.05"
          aria-label="Zoom"
        />
      </template>
    </label>
    <div v-if="live" class="rotate">↔ &nbsp; Drag to rotate</div>
  </template>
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
