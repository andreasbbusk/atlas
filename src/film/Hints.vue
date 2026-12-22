<script setup lang="ts">
import { computed } from 'vue'
import { ramp } from '../story/math.ts'
import type { Act } from '../story/shots/shot.ts'
import { pointed } from '../story/timeline.ts'
import Photo from './Photo.vue'
import type { Spot } from './screen.ts'

// What is drawn over the picture where something can be aimed at or found.
const props = defineProps<{
  time: number
  act?: Act
  view: Spot
  film?: HTMLCanvasElement
  target?: Spot
  earth?: Spot
}>()

// The ring that closes in on Earth.
const mark = computed(() => {
  const since = props.time - pointed
  if (!props.earth || since <= 0 || since >= 11) return
  const size = 34 + innerHeight * 0.7 * (1 - ramp(since / 1.1)) ** 3
  return {
    left: `${props.earth.x}px`,
    top: `${props.earth.y}px`,
    width: `${size}px`,
    height: `${size}px`,
    opacity: ramp(since / 0.4) * ramp(11 - since),
  }
})
</script>

<template>
  <div class="hints" aria-hidden="true">
    <Photo :time="time" :aiming="act?.aims === 'camera'" :view="view" :film="film" />
    <Transition name="target">
      <svg v-if="target" class="target" viewBox="0 0 60 60" :style="{ left: `${target.x}px`, top: `${target.y}px` }">
        <circle cx="30" cy="30" r="17" />
        <path d="M30 4v12M30 44v12M4 30h12M44 30h12" />
      </svg>
    </Transition>
    <i v-if="mark" class="mark" :style="mark" />
  </div>
</template>

<style scoped>
.hints {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.target-enter-active {
  transition: opacity 0.8s ease-out;
}
.target-leave-active {
  transition: opacity 0.35s;
}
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
.mark {
  position: absolute;
  translate: -50% -50%;
  border-radius: 50%;
  border: 1px solid #fffc;
}
</style>
