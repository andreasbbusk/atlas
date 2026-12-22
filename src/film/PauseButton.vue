<script setup lang="ts">
import Ring from './Ring.vue'

// The ring around the button shows how far the story has come.
defineProps<{ told: number }>()
const still = defineModel<boolean>({ required: true })
</script>

<template>
  <button class="still" :aria-label="still ? 'Resume motion' : 'Pause motion'" @click="still = !still">
    <svg viewBox="-10 -10 20 20" aria-hidden="true">
      <Ring :r="16" :full="told" />
      <path fill="currentColor" :d="still ? 'M-4-6L6 0L-4 6Z' : 'M-3.500-5h2v10h-2zM1.500-5h2v10h-2z'" />
    </svg>
  </button>
</template>

<style scoped>
.still {
  position: absolute;
  z-index: 1;
  right: 14px;
  bottom: 18px;
  width: 44px;
  height: 44px;
  padding: 12px;
  color: var(--ink);
  opacity: 0.9;
  filter: drop-shadow(0 0 3px #000a);
  transition: opacity 0.2s;
}
.bright .still {
  filter: none;
}
.still:hover,
.still:focus-visible {
  opacity: 1;
}
.still svg {
  display: block;
  width: 20px;
  stroke-width: 1.6;
  overflow: visible;
}
</style>
