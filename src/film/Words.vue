<script setup lang="ts">
import type { lines } from '../story/timeline.ts'

// What is being said, and the name of the world it is said about.
defineProps<{ line?: (typeof lines)[number] }>()

// Set the first stroke of each letter on the margin, not the empty space every letter carries.
const pen = document.createElement('canvas').getContext('2d')!
function margin(text: string, font: string) {
  pen.font = font
  return `${(pen.measureText(text[0]!).actualBoundingBoxLeft / 100).toFixed(4)}em`
}
</script>

<template>
  <div class="words">
    <Transition name="line">
      <div v-if="line" :key="line.from" class="passage">
        <h2 v-if="line.title" :style="{ marginLeft: margin(line.title, '300 extra-expanded 100px Anybody') }">
          {{ line.title }}
        </h2>
        <p :style="{ marginLeft: margin(line.text, '400 100px Onest') }">
          <template v-for="(word, i) of line.text.split(' ')" :key="i"
            ><span :style="{ '--i': i }">{{ word }}</span>{{ ' ' }}</template
          >
        </p>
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
  font-size: clamp(2.75rem, 5.6vw, 6.5rem);
  text-wrap: balance;
}
p {
  font-size: clamp(1.375rem, 2.25vw, 2.5rem);
  line-height: 1.28;
  letter-spacing: -0.02em;
  text-wrap: pretty;
}
span {
  display: inline-block;
}
/* Words arrive on their own once called, so nobody stops at half a sentence. */
.line-enter-active {
  transition: opacity 1.4s;
}
.line-enter-active h2,
.line-enter-active span {
  transition:
    opacity 0.7s ease-out,
    translate 0.8s var(--out);
  transition-delay: calc(var(--i, 0) * 26ms);
}
.line-enter-from h2,
.line-enter-from span {
  opacity: 0;
  translate: 0 0.28em;
}
.line-leave-active {
  transition: opacity 0.3s ease-in;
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
