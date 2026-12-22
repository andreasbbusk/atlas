<script setup lang="ts">
// A circle that fills up. It takes its colour and stroke from where it stands.
defineProps<{ r: number; full: number }>()
</script>

<template>
  <circle :r="r" class="rail" />
  <circle :r="r" class="run" pathLength="1" :style="{ strokeDashoffset: 1 - full }" />
</template>

<style scoped>
circle {
  fill: none;
  stroke: currentColor;
  rotate: -90deg;
}
.rail {
  opacity: 0.3;
}
.run {
  stroke-dasharray: 1 1;
}
</style>
