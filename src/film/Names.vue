<script setup lang="ts">
import type { Label } from './labels.ts'

// Names beside the points of light, and notes set on a part of the picture itself.
defineProps<{ labels: Label[]; notes: Label[] }>()
</script>

<template>
  <div class="labels" aria-hidden="true">
    <template v-for="(set, kind) of { name: labels, note: notes }" :key="kind">
      <span
        v-for="l of set"
        :key="l.name"
        :class="kind"
        :style="{ opacity: l.opacity, transform: `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px)` }"
        >{{ l.name }}</span
      >
    </template>
  </div>
</template>

<style scoped>
span {
  position: absolute;
  left: 0;
  top: 0;
  translate: -50% 0;
  font-size: clamp(0.9375rem, 1.05vw, 1.25rem);
  line-height: 1;
  white-space: nowrap;
  text-shadow:
    0 0 6px #000,
    0 0 2px #000;
}
.name {
  padding-top: 17px;
}
.note {
  translate: -50% -50%;
  font-weight: 500;
}
.jumping .labels {
  opacity: 0;
  transition: opacity 0.25s;
}
</style>
