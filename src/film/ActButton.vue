<script setup lang="ts">
import type { Act } from '../story/shots/shot.ts'

// What to do, always in the same place, and a ring that spreads from where the hand pressed.
defineProps<{ act?: Act; finger: { x: number; y: number; at?: number } }>()
defineEmits<{ fire: [] }>()
</script>

<template>
  <Transition name="act">
    <!-- A press with the hand is the whole screen's. This one is for keys, screen readers and switches. -->
    <button v-if="act" :key="act.at" class="act control main" @click="$event.detail || $emit('fire')">
      <svg viewBox="-14 -14 28 28" aria-hidden="true">
        <circle class="rim" r="12" />
        <circle class="dot" r="5" />
      </svg>
      {{ act.say }}
    </button>
  </Transition>
  <i
    v-if="finger.at !== undefined"
    :key="finger.at"
    class="finger"
    aria-hidden="true"
    :style="{ left: `${finger.x}px`, top: `${finger.y}px` }"
  />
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
.rim {
  fill: none;
  stroke: currentColor;
  opacity: 0.35;
}
.dot {
  fill: currentColor;
  transition: scale 0.3s var(--out);
  animation: beckon 2.4s ease-in-out infinite;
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
  width: 120px;
  height: 120px;
  translate: -50% -50%;
  border: 1.5px solid #fff;
  border-radius: 50%;
  opacity: 0;
  pointer-events: none;
  animation: spread 0.7s var(--out);
}
@keyframes spread {
  from {
    opacity: 0.9;
    scale: 0.15;
  }
}
@media (aspect-ratio < 1.15) {
  .act.control {
    bottom: 4vh;
  }
}
</style>
