<script setup lang="ts">
defineProps<{ shown: boolean }>()
</script>

<template>
  <h1 :class="{ shown }">The Goldilocks Paradox</h1>
</template>

<style scoped>
h1 {
  position: absolute;
  inset: 9.5vh 0 auto;
  text-align: center;
  font-size: clamp(3rem, min(8.2vw, 15.5vh), 10rem);
  text-wrap: balance;
  opacity: 0;
  translate: 0 -10px;
  transition:
    opacity 0.35s,
    translate 0.35s;
}
h1.shown {
  opacity: 1;
  translate: 0 0;
  transition:
    opacity 1.4s ease-out 0.2s,
    translate 1.4s var(--out) 0.2s;
}
</style>
