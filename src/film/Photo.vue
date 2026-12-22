<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ease, ramp } from '../story/math.ts'
import { KEPT } from '../story/photo.ts'
import { photo } from '../story/timeline.ts'
import type { Spot } from './screen.ts'

// The viewer takes a picture on Venus. What the frame held becomes a print, and moves aside.
const props = defineProps<{ time: number; aiming: boolean; view: Spot; film?: HTMLCanvasElement }>()

const since = computed(() => props.time - photo)
const taken = computed(() => since.value > 0 && since.value < KEPT)
const finder = ref<HTMLElement>()
const print = ref<HTMLCanvasElement>()

// Runs right after the frame is drawn, while the canvas still holds it.
watch(
  taken,
  () => {
    const [from, to, box] = [props.film, print.value, finder.value?.getBoundingClientRect()]
    if (!taken.value || !from || !to || !box) return
    const [x, y] = [from.width / innerWidth, from.height / innerHeight]
    to.width = box.width * x
    to.height = box.height * y
    to.getContext('2d')!.drawImage(from, box.x * x, box.y * y, to.width, to.height, 0, 0, to.width, to.height)
  },
  { flush: 'post' },
)
const style = computed(() => ({
  '--x': props.view.x,
  '--y': props.view.y,
  '--aside': ease(ramp((since.value - 0.45) / 1.5)),
  '--flash': 1 - ramp((since.value - 0.05) / 0.5),
  opacity: ramp((KEPT - since.value) / 0.7),
}))
</script>

<template>
  <Transition name="photo">
    <div v-if="aiming || taken" class="photo" :style="taken ? style : { '--x': view.x, '--y': view.y }">
      <b v-if="!taken" />
      <div ref="finder" class="finder" />
      <figure v-if="taken">
        <canvas ref="print" />
        <figcaption>Venus, 1 March 1982</figcaption>
      </figure>
    </div>
  </Transition>
</template>

<style scoped>
/* The viewfinder follows the hand, and holds still once the picture is taken. */
.photo {
  --wide: 58vw;
  --high: 72vh;
  --left: calc(50vw + var(--x) * 11vw);
  --top: calc(52vh + var(--y) * 5vh);
  /* Where the print comes to rest, and how small. */
  --rest-left: 81vw;
  --rest-top: 46vh;
  --rest-scale: 0.45;
}
.finder,
b {
  position: absolute;
  left: var(--left);
  top: var(--top);
  width: var(--wide);
  height: var(--high);
  translate: -50% -50%;
}
/* The corners of the viewfinder. */
b {
  --c: #fffc 0 0;
  background:
    linear-gradient(var(--c)) 0 0 / 26px 1px,
    linear-gradient(var(--c)) 0 0 / 1px 26px,
    linear-gradient(var(--c)) 100% 0 / 26px 1px,
    linear-gradient(var(--c)) 100% 0 / 1px 26px,
    linear-gradient(var(--c)) 0 100% / 26px 1px,
    linear-gradient(var(--c)) 0 100% / 1px 26px,
    linear-gradient(var(--c)) 100% 100% / 26px 1px,
    linear-gradient(var(--c)) 100% 100% / 1px 26px;
  background-repeat: no-repeat;
}
figure {
  --edge-of: 20px;
  position: absolute;
  left: calc(var(--left) + (var(--rest-left) - var(--left)) * var(--aside));
  top: calc(var(--top) + (var(--rest-top) - var(--top)) * var(--aside));
  margin: 0;
  padding: var(--edge-of) var(--edge-of) 0;
  background: #f3f1ec;
  box-shadow: 0 24px 70px #0007;
  translate: -50% -50%;
  scale: calc(1 - (1 - var(--rest-scale)) * var(--aside));
  rotate: calc(2.2deg * var(--aside));
}
figure::after {
  content: '';
  position: absolute;
  inset: 0;
  background: #fff;
  opacity: var(--flash);
}
canvas {
  display: block;
  width: var(--wide);
  height: var(--high);
}
figcaption {
  padding: 18px 4px 22px;
  color: #26231f;
  font-size: 30px;
  line-height: 1.2;
}
.photo-enter-active {
  transition: opacity 0.9s;
}
.photo-enter-from {
  opacity: 0;
}
@media (aspect-ratio < 1.15) {
  .photo {
    --wide: 84vw;
    --high: 46vh;
    --top: calc(44vh + var(--y) * 4vh);
    --rest-left: 66vw;
    --rest-top: 21vh;
  }
}
</style>
