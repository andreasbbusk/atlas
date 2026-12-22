<script setup lang="ts">
import type { Act } from '../story/shots/shot.ts'
import Ring from './Ring.vue'

// What to do, always in the same place, and the same ring where the hand is.
defineProps<{ act?: Act; charge: number; finger: { x: number; y: number; at?: number } }>()
defineEmits<{ fire: [] }>()
</script>

<template>
  <Transition name="act">
    <!-- A press with the hand is the whole screen's. This one is for keys, screen readers and switches. -->
    <button
      v-if="act"
      :key="act.at"
      class="act control main"
      :class="{ pressed: charge }"
      @click="$event.detail || $emit('fire')"
    >
      <svg viewBox="-14 -14 28 28" aria-hidden="true">
        <Ring :r="12" :full="charge" />
        <circle class="dot" r="5" />
      </svg>
      <span>{{ act.say }}</span>
    </button>
  </Transition>
  <svg
    class="finger"
    :class="{ shown: act && finger.at === act.at }"
    viewBox="-50 -50 100 100"
    aria-hidden="true"
    :style="{ left: `${finger.x}px`, top: `${finger.y}px` }"
  >
    <Ring :r="46" :full="charge" />
  </svg>
</template>

<style scoped>
/* No blur behind it: over a moving picture that costs as much as the ground does. */
.act.control {
  position: absolute;
  z-index: 2;
  left: 50%;
  bottom: 6vh;
  translate: -50% 0;
  padding-left: 16px;
}
.act svg {
  width: 28px;
  height: 28px;
  stroke-width: 1.8;
  overflow: visible;
}
.dot {
  fill: currentColor;
  transition: scale 0.3s var(--out);
  animation: beckon 2.4s ease-in-out infinite;
}
.pressed .dot {
  scale: 1.5;
  animation: none;
}
@keyframes beckon {
  50% {
    scale: 0.6;
    opacity: 0.6;
  }
}
.act-enter-active {
  transition:
    opacity 0.8s ease-out,
    transform 0.9s var(--out);
}
.act-leave-active {
  transition:
    opacity 0.35s,
    transform 0.35s ease-in;
}
.act-enter-from {
  opacity: 0;
  transform: translateY(12px);
}
.act-leave-to {
  opacity: 0;
  transform: scale(0.94);
}
.finger {
  position: absolute;
  z-index: 2;
  width: 96px;
  height: 96px;
  translate: -50% -50%;
  color: #fff;
  stroke-width: 2.5;
  opacity: 0;
  scale: 0.5;
  pointer-events: none;
  transition:
    opacity 0.25s,
    scale 0.45s var(--out);
}
.finger.shown {
  opacity: 1;
  scale: 1;
}
@media (aspect-ratio < 1.15) {
  .act.control {
    bottom: 4vh;
  }
}
</style>
