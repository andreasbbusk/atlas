<script setup lang="ts">
import { computed } from 'vue'
import type { lines } from '../story/timeline.ts'

// What is being said, and the name of the world it is said about.
const props = defineProps<{ line?: (typeof lines)[number] }>()

// Each sentence has its own line, and a number is never parted from what it counts.
const sentences = computed(() =>
  (props.line?.text.split(/(?<=[.?!]) /) ?? []).map((s) => s.replace(/(\d) (?=\S)|(Venera) /g, '$1$2\u00a0')),
)

// Set the first stroke of each name on the margin, not the empty space every letter carries.
const pen = document.createElement('canvas').getContext('2d')!
function margin(title: string) {
  pen.font = '300 100px Satoshi'
  return `${(pen.measureText(title[0]!).actualBoundingBoxLeft / 100).toFixed(4)}em`
}
</script>

<template>
  <div class="words">
    <Transition name="line">
      <div v-if="line" :key="line.from" class="passage">
        <h2 v-if="line.title" :style="{ marginLeft: margin(line.title) }">{{ line.title }}</h2>
        <p v-for="(sentence, i) of sentences" :key="i" :style="{ '--i': i }">{{ sentence }}</p>
      </div>
    </Transition>
  </div>
  <p class="unseen" aria-live="polite">{{ line?.text }}</p>
</template>

<style scoped>
/* One place for the words in space, one under the sky of a world. The same margin for both. */
.words {
  position: absolute;
  z-index: 1;
  inset: 0 auto 0 var(--edge);
  width: min(33vw, 38rem);
  color: var(--ink);
  pointer-events: none;
}
.grounded .words {
  width: min(44vw, 46rem);
}
.bright .words {
  width: min(34vw, 40rem);
}
.jumping .words {
  opacity: 0;
  transition: opacity 0.25s;
}
.passage {
  position: absolute;
  inset-inline: 0;
  top: 50%;
  translate: 0 -50%;
  text-shadow: var(--shade);
}
.grounded .passage {
  top: 13vh;
  translate: 0 0;
}
h2 {
  margin-bottom: 0.36em;
  font-size: clamp(3rem, 7.6vw, 8.5rem);
  text-wrap: balance;
}
p {
  font-size: clamp(1.3125rem, 1.96vw, 2.3125rem);
  line-height: 1.32;
  letter-spacing: -0.005em;
  text-wrap: balance;
}
p + p {
  margin-top: 0.5em;
}
/* A sentence at a time. The second waits until the first can have been read. */
.line-enter-active {
  transition: opacity 2.4s;
}
.line-enter-active h2,
.line-enter-active p {
  transition:
    opacity 0.7s ease-out calc(var(--i, 0) * 1.1s),
    translate 0.9s var(--out) calc(var(--i, 0) * 1.1s);
}
.line-enter-from h2,
.line-enter-from p {
  opacity: 0;
  translate: 0 10px;
}
.line-leave-active {
  transition: opacity 0.35s ease-in;
}
.line-leave-to {
  opacity: 0;
}
.unseen {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
/* Below this width the words go under the world, whatever side they had. */
@media (aspect-ratio < 1.15) {
  .words,
  .grounded .words {
    inset: auto var(--edge) calc(8vh + 76px);
    width: auto;
  }
  .passage,
  .grounded .passage {
    inset: auto 0 0;
    translate: 0 0;
  }
}
</style>
