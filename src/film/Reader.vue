<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { type Version, pieces, versions } from './article.ts'
import type { createReader } from './reader.ts'
import type { Spot } from './screen.ts'

// An offer that hangs over the rover, and the article behind it. Nobody has to read it.
const props = defineProps<{ offer?: Spot; reader: ReturnType<typeof createReader> }>()
const { open, reading, look, start, close } = props.reader

const version = ref<Version>('Default')
const panel = ref<HTMLElement>()
const button = ref<HTMLElement>()
// The pressed button goes away. Hand the keyboard on, and back again after.
let byKey = false
function begin(event: MouseEvent) {
  byKey = !event.detail
  start()
}
watch(open, async (now) => {
  await nextTick()
  if (now) panel.value?.focus()
})
watch(
  () => !!props.offer && !reading.value,
  async (back) => {
    if (!back || !byKey) return
    await nextTick()
    button.value?.focus()
  },
)
</script>

<template>
  <Transition name="offer">
    <button
      v-if="offer"
      ref="button"
      class="offer control"
      :style="{ left: `${offer.x.toFixed(1)}px`, top: `${offer.y.toFixed(1)}px` }"
      @click="begin"
    >
      Read about the rover
    </button>
  </Transition>
  <Transition name="article">
    <article v-if="open" class="article" aria-labelledby="article-title" @wheel.stop>
      <header>
        <h2 id="article-title">The rover and the rock</h2>
        <button class="close" aria-label="Close the article" @click="close">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>
        </button>
        <div class="versions" role="group" aria-label="Length of the article">
          <button v-for="(_, name) of versions" :key="name" :aria-pressed="version === name" @click="version = name">
            {{ name }}
          </button>
        </div>
      </header>
      <div ref="panel" :key="version" class="text" tabindex="0">
        <template v-for="paragraph of versions[version]" :key="paragraph">
          <h3 v-if="paragraph.startsWith('## ')">{{ paragraph.slice(3) }}</h3>
          <p v-else>
            <template v-for="({ text, look: to, link }, k) of pieces(paragraph)" :key="k">
              <button v-if="to" class="look" :aria-pressed="look === to" @click="look = look === to ? 'rover' : to">
                <svg viewBox="-8 -8 16 16" aria-hidden="true">
                  <circle class="rim" r="6.5" />
                  <circle class="dot" r="2.5" /></svg
                ><span>{{ text }}</span></button
              ><a v-else-if="link" :href="link" target="_blank" rel="noopener">{{ text }}</a
              ><template v-else>{{ text }}</template>
            </template>
          </p>
        </template>
      </div>
    </article>
  </Transition>
</template>

<style scoped>
.offer {
  position: absolute;
  z-index: 2;
  translate: -50% calc(-100% - 14px);
}
/* A thread down to the one it is about. */
.offer::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  width: 1px;
  height: 14px;
  background: #fffc;
}
.offer-enter-active {
  transition: opacity 0.8s ease-out 0.5s;
}
.offer-leave-active {
  transition: opacity 0.25s;
}
.offer-enter-from,
.offer-leave-to {
  opacity: 0;
}

.article {
  position: absolute;
  z-index: 2;
  left: var(--edge);
  top: 9vh;
  display: flex;
  flex-direction: column;
  width: clamp(22rem, 35vw, 34rem);
  max-height: 82vh;
  border-radius: 12px;
  overflow: hidden;
  background: var(--ink);
  color: var(--paper);
  box-shadow: 0 24px 70px #0007;
  cursor: auto;
  user-select: text;
  -webkit-user-select: text;
}
.text:focus {
  outline: none;
}
header {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: start;
  gap: 0 16px;
  padding: 26px 32px 0;
}
h2 {
  padding-top: 6px;
  font-size: clamp(1.625rem, 2.1vw, 2.25rem);
  font-weight: 400;
  letter-spacing: -0.035em;
  text-wrap: balance;
}
.close {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin: -4px -14px 0 0;
}
.close svg {
  width: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
}
.versions {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
  gap: 24px;
  border-bottom: 1px solid #0b101922;
}
.versions button {
  min-height: 44px;
  margin-bottom: -1px;
  border-bottom: 1.5px solid #0000;
  color: #0b1019b0;
  font-size: 1.0625rem;
  transition:
    color 0.2s,
    border-color 0.2s;
}
.versions button[aria-pressed='true'] {
  border-color: currentColor;
  color: inherit;
}
.text {
  overflow-y: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
  padding: 24px 32px 32px;
  scrollbar-width: thin;
  scrollbar-color: #0b101940 #0000;
  font-size: clamp(1.0625rem, 1.2vw, 1.25rem);
  line-height: 1.55;
  animation: turn 0.4s ease-out;
}
@keyframes turn {
  from {
    opacity: 0;
  }
}
p {
  text-wrap: pretty;
}
p + p {
  margin-top: 1em;
}
h3 {
  margin: 1.9em 0 0.5em;
  font-size: 1.125em;
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: -0.01em;
}
/* A quiet line leads to a source. A marked word turns the camera. */
a {
  text-decoration: underline #0b101955 1px;
  text-underline-offset: 0.22em;
}
/* As flat as the words around it, so no line is pushed apart. */
.look {
  line-height: 1;
  user-select: text;
  -webkit-user-select: text;
  transition: color 0.2s;
}
.look span {
  text-decoration: underline #c0601f 2px;
  text-underline-offset: 0.22em;
}
/* The ring of the button that carries the story on, here as a target to send the camera to. */
.look svg {
  width: 0.76em;
  margin-right: 0.26em;
  /* Its middle on the middle of the small letters. */
  vertical-align: calc(0.5ex - 0.38em);
  overflow: visible;
}
.rim {
  fill: none;
  stroke: #c0601f;
  stroke-width: 1.6;
}
.dot {
  fill: #c0601f;
  transition: scale 0.3s var(--out);
}
.look[aria-pressed='true'] {
  color: #9c4415;
}
.look[aria-pressed='true'] .dot {
  scale: 2.6;
}
@media (hover: hover) {
  .look:hover {
    color: #9c4415;
  }
  .look[aria-pressed='false']:hover .dot {
    scale: 1.5;
  }
  a:hover,
  .versions button:hover {
    color: #0b1019;
    text-decoration-color: currentColor;
  }
}
.article-enter-active {
  transition:
    opacity 0.7s ease-out 0.5s,
    transform 0.9s var(--out) 0.5s;
}
.article-leave-active {
  transition: opacity 0.25s;
}
.article-enter-from {
  opacity: 0;
  transform: translateY(12px);
}
.article-leave-to {
  opacity: 0;
}
/* On a narrow screen it lies under the rover. */
@media (aspect-ratio < 1.15) {
  .article {
    inset: auto 12px 12px;
    width: auto;
    max-height: 54vh;
  }
  header {
    padding: 16px 20px 0;
  }
  .text {
    padding: 18px 20px 24px;
  }
}
</style>
