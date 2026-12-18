<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { observations } from './core/observations'
import { animate } from 'motion'
import Scene from './components/Scene.vue'
import { useTour } from './composables/useTour'
import { bodies, id as bodyId } from './core/bodies'
import {
  STEP as step,
  clamp,
  end,
  passages,
  readingFade,
  shots,
  storyAt,
  subject,
} from './core/journey'

const sun = bodyId('Sun')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const paused = ref(reduced)
const exploring = ref<number>()
const focused = computed(() => exploring.value !== undefined)
const selected = ref(0)
const angle = ref(-60)
const zoom = ref(1)
const dialName = computed(() =>
  exploring.value === sun ? 'Solar eclipse' : 'Sunlight',
)
const reading = computed(() => {
  if (exploring.value !== sun) return lit.value + '% illuminated'
  if (Math.abs(angle.value) >= 175) return 'Clear'
  if (angle.value === 0) return 'Totality'
  return angle.value < 0 ? 'Ingress' : 'Egress'
})
const lit = computed(() =>
  Math.round(50 * (1 + Math.cos((angle.value * Math.PI) / 180))),
)
const live = ref(false)

const { position, select, stop, start } = useTour(reduced, () => {
  if (focused.value) leave()
})
const chapter = computed(() => Math.round(position.value))
const passage = computed(() => passages[chapter.value]!)
const shot = computed(() => shots[passage.value.chapter]!)
const lines = computed(() =>
  passages.filter((p) => p.chapter === passage.value.chapter),
)
const featured = computed(() => subject(shot.value))
const body = computed(() => bodies[exploring.value ?? featured.value]!)
const options = computed(() => observations[body.value.name])
const observation = computed(() => options.value[selected.value]!)
const aim = ref<[number, number, number]>([0, 0, 0])
let transition: ReturnType<typeof animate> | undefined
function rotate(dx: number, dy: number) {
  transition?.stop()
  const [x, y, layer] = aim.value
  aim.value = [x - dx, clamp(y + dy, -1.56, 1.56), layer]
}
function choose(index: number, immediate = false) {
  transition?.stop()
  transition = undefined
  selected.value = index
  const {
    pose: [longitude, pitch, scale, light],
    layer = 0,
  } = observation.value
  const [x, y, previousLayer] = aim.value
  const z = zoom.value
  const a = angle.value
  const dx = longitude - x - Math.round(longitude - x)
  function move(t: number) {
    aim.value = [
      x + dx * t,
      y + (pitch - y) * t,
      previousLayer + (layer - previousLayer) * t,
    ]
    zoom.value = t === 1 ? scale : z + (scale - z) * t
    angle.value = Math.round(a + (light - a) * t)
  }
  if (immediate || reduced || !live.value) move(1)
  else
    transition = animate(0, 1, {
      duration: 0.88,
      ease: [0.45, 0, 0.2, 1],
      onUpdate: move,
    })
}
const view = computed(() => storyAt(reduced ? chapter.value : position.value))
const distance = computed(() => 1 + view.value.cooling * 0.2)
const fades = computed(() => readingFade(position.value))
const fade = computed(() => (reduced || focused.value ? 1 : fades.value.panel))
const textFade = computed(() => (reduced ? 1 : fades.value.text))
watch(
  shot,
  (s) => {
    document.title = s.title + ' · Atlas'
  },
  { immediate: true },
)

function explore(id = featured.value) {
  if (focused.value) return
  stop()
  exploring.value = id
  const source =
    id === featured.value ? shot.value : shots.find((s) => subject(s) === id)!
  worldOnLeft.value = source.x < 0.5
  const invitation =
    id === featured.value ? passage.value.explore : source.explore
  choose(invitation?.[0] ?? 0, true)
}
function leave() {
  transition?.stop()
  exploring.value = undefined
  start()
}
function toggleFocus() {
  if (focused.value) leave()
  else explore()
}
const worldOnLeft = ref(false)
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
onMounted(() => window.addEventListener('keydown', keys))
onUnmounted(() => window.removeEventListener('keydown', keys))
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
        @rotate="rotate"
        :angle
        :zoom
        :aim
        :selected
        :world-on-left
        @live="live = $event"
        :position="view.camera"
        :cooling="view.cooling"
        :reveal="view.reveal"
        :paused
        :exploring
        :reduced
      />
      <div class="shade" :class="{ mirrored: worldOnLeft }" />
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
          v-if="passage.explore"
          class="close-up"
          :style="{ opacity: textFade }"
          :disabled="fade * textFade < 0.5"
          @click="explore()"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="7" />
            <path d="M15 15l6 6M6.5 10h7M10 6.5v7" />
          </svg>
          {{ passage.explore[1] }}
        </button>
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
    <button
      v-if="focused || !passage.explore"
      class="explore"
      @click="toggleFocus"
    >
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
    <section
      class="guide"
      :class="{ mirrored: worldOnLeft }"
      data-lenis-prevent
      :aria-label="body.name + ' observations'"
    >
      <div class="facts">
        <h2>{{ body.name }}</h2>
        {{ body.type }} · {{ body.diameter }} km across
        <div v-if="body.year">{{ body.year }} per orbit</div>
      </div>
      <div class="choices">
        <button
          v-for="(item, i) of options"
          :key="item.title"
          :aria-pressed="selected === i"
          @click="choose(i)"
        >
          <span>0{{ i + 1 }}</span>{{ item.title }}
        </button>
      </div>
      <p aria-live="polite">{{ observation.text }}</p>
      <div class="instruments" @input="transition?.stop()">
        <label v-if="live" class="dial">
          {{ dialName }} <output>{{ reading }}</output>
          <input
            v-model.number="angle"
            type="range"
            min="-180"
            max="180"
            :aria-label="dialName"
            :aria-valuetext="reading + ', ' + angle + ' degrees'"
          />
        </label>
        <label class="dial">
          Zoom <output>{{ zoom.toFixed(1) }}×</output>
          <input
            v-model.number="zoom"
            type="range"
            min="1"
            max="3"
            step="0.05"
            aria-label="Zoom"
          />
        </label>
      </div>
    </section>
    <div v-if="live" class="rotate" :class="{ mirrored: worldOnLeft }">
      {{
        body.name === 'Saturn' || body.name === 'Uranus'
          ? '↕  Drag to tilt the rings'
          : '↔  Drag to rotate'
      }}
    </div>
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
