<script setup lang="ts">
import { computed } from 'vue'
import { ramp } from '../story/math.ts'
import { SCAN } from '../story/photo.ts'
import type { Act } from '../story/shots/shot.ts'
import { photo, pointed } from '../story/timeline.ts'
import type { Tip } from './answers.ts'
import type { Spot } from './screen.ts'

// What is drawn over the picture where something can be aimed at or found.
const props = defineProps<{
  time: number
  act?: Act
  charge: number
  view: Spot
  target?: Spot
  tip?: Tip
  earth?: Spot
}>()

// The picture coming in, line by line.
const read = computed(() => (props.time - photo) / SCAN)
// The ring that closes in on Earth.
const mark = computed(() => {
  const since = props.time - pointed
  if (!props.earth || since <= 0 || since >= 12) return
  const size = 34 + innerHeight * 0.7 * (1 - ramp(since / 1.1)) ** 3
  return {
    left: `${props.earth.x}px`,
    top: `${props.earth.y}px`,
    width: `${size}px`,
    height: `${size}px`,
    opacity: ramp(since / 0.4) * ramp(12 - since),
  }
})
</script>

<template>
  <div class="hints" aria-hidden="true">
    <!-- Venera's camera read the scene line by line. Colour arrives with each one. -->
    <Transition name="photo">
      <div
        v-if="(read > 0 && read < 1) || act?.aims === 'camera'"
        class="photo"
        :style="{ '--read': Math.max(0, read), '--x': view.x, '--y': view.y }"
      >
        <i v-if="read > 0" /><b />
      </div>
    </Transition>
    <Transition name="target">
      <svg
        v-if="target && !charge"
        class="target"
        viewBox="0 0 60 60"
        :style="{ left: `${target.x}px`, top: `${target.y}px` }"
      >
        <circle cx="30" cy="30" r="17" />
        <path d="M30 4v12M30 44v12M4 30h12M44 30h12" />
      </svg>
    </Transition>
    <span
      v-if="tip"
      class="tip"
      :style="{ opacity: tip.opacity, transform: `translate(${tip.x.toFixed(1)}px, ${tip.y.toFixed(1)}px)` }"
      >{{ tip.text }}</span
    >
    <i v-if="mark" class="mark" :style="mark" />
  </div>
</template>

<style scoped>
.hints {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
/* Venera's viewfinder follows the hand, and holds still once the picture is being read. */
.photo {
  position: absolute;
  left: calc(50% + var(--x) * 11vw);
  top: calc(52% + var(--y) * 5vh);
  width: 58vw;
  height: 62vh;
  translate: -50% -50%;
}
.photo i {
  position: absolute;
  inset: 0 0 0 calc(var(--read) * 100%);
  -webkit-backdrop-filter: grayscale(1) brightness(0.62) contrast(1.25);
  backdrop-filter: grayscale(1) brightness(0.62) contrast(1.25);
  border-left: 1px solid #fff9;
  box-shadow: -14px 0 40px -6px #ffd9a066;
}
/* The corners of the viewfinder. */
.photo b {
  --c: #fffc 0 0;
  position: absolute;
  inset: 0;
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
.photo-enter-active,
.photo-leave-active {
  transition: opacity 0.9s;
}
.target-enter-active {
  transition: opacity 0.8s ease-out;
}
.target-leave-active {
  transition: opacity 0.35s;
}
.photo-enter-from,
.photo-leave-to,
.target-enter-from,
.target-leave-to {
  opacity: 0;
}
.target {
  position: absolute;
  width: 60px;
  height: 60px;
  translate: -50% -50%;
  fill: none;
  stroke: #fff;
  stroke-width: 1.5;
  filter: drop-shadow(0 0 2px #000a);
}
/* What water would do where the pointer is. */
.tip {
  position: absolute;
  left: 0;
  top: 0;
  translate: -50% -38px;
  padding: 6px 10px;
  border-radius: 8px;
  background: #060a12d9;
  font-size: 0.9375rem;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
}
.mark {
  position: absolute;
  translate: -50% -50%;
  border-radius: 50%;
  border: 1px solid #fffc;
}
@media (aspect-ratio < 1.15) {
  .photo {
    width: 84vw;
    height: 46vh;
    top: calc(38% + var(--y) * 4vh);
  }
}
</style>
