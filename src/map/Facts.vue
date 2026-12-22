<script setup lang="ts">
import type { WorldName } from '../story/orbits.ts'
import { facts } from './facts.ts'

defineProps<{ name: WorldName }>()
defineEmits<{ land: [] }>()
</script>

<template>
  <div class="facts">
    <h2>{{ name }}</h2>
    <dl>
      <div v-for="(told, about) of facts[name].told" :key="about">
        <dt>{{ about }}</dt>
        <dd>{{ told }}</dd>
      </div>
    </dl>
    <button v-if="facts[name].ground" class="control main" @click="$emit('land')">{{ facts[name].ground }}</button>
  </div>
</template>

<style scoped>
.facts {
  position: absolute;
  left: var(--edge);
  top: 50%;
  translate: 0 -50%;
  width: min(33vw, 34rem);
  pointer-events: none;
}
h2 {
  margin: 0 0 0.5em -0.04em;
  font-size: clamp(2.75rem, 5.6vw, 6.5rem);
}
dl {
  margin-bottom: 1.8em;
  font-size: clamp(1.0625rem, 1.4vw, 1.5rem);
  line-height: 1.35;
}
dl div {
  display: grid;
  grid-template-columns: 5.6em 1fr;
  padding: 0.4em 0;
}
dt {
  opacity: 0.8;
}
dd {
  text-wrap: balance;
}
.control {
  pointer-events: auto;
}
@media (aspect-ratio < 1.15) {
  .facts {
    top: auto;
    bottom: calc(5vh + 72px);
    translate: none;
    width: auto;
    right: var(--edge);
  }
  h2 {
    margin-bottom: 0.4em;
    font-size: 2.25rem;
  }
  dl {
    margin-bottom: 1.1em;
    font-size: 1rem;
  }
  dl div {
    padding: 0.3em 0;
  }
}
</style>
