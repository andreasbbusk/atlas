<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import type { WorldName } from '../story/orbits.ts'
import Facts from './Facts.vue'
import { createHand } from './hand.ts'
import type { SolarMap } from './map.ts'

const props = defineProps<{ map: SolarMap; labels: { name: string; x: number; y: number; opacity: number }[] }>()
const emit = defineEmits<{ leave: [] }>()

const { level, name, moving, outer } = props.map

const touch = matchMedia('(pointer: coarse)').matches
const root = ref<HTMLElement>()
// A flight takes the pressed button away. Hand the keyboard on to where it landed.
watch(moving, async (now) => {
  await nextTick()
  if (now || !document.activeElement?.matches('body, .back')) return
  root.value?.querySelector<HTMLElement>(level.value === 'map' ? `[data-world="${name.value}"]` : '.back')?.focus()
})

const hand = createHand(props.map)
function back() {
  if (level.value === 'map') emit('leave')
  else props.map.go(level.value === 'ground' ? 'world' : 'map')
}
function keys(event: KeyboardEvent) {
  const turns: Record<string, () => void> = {
    Escape: back,
    ArrowLeft: () => props.map.turn(60, 0),
    ArrowRight: () => props.map.turn(-60, 0),
    ArrowUp: () => props.map.turn(0, 40),
    ArrowDown: () => props.map.turn(0, -40),
    '+': () => props.map.zoom(-0.25),
    '-': () => props.map.zoom(0.25),
  }
  if (event.altKey || event.ctrlKey || event.metaKey || !turns[event.key]) return
  event.preventDefault()
  turns[event.key]!()
}
defineExpose({ keys })
</script>

<template>
  <section ref="root" class="map" aria-label="Map of the solar system">
    <div class="hand" v-on="hand" />

    <button
      v-for="l of labels"
      :key="l.name"
      class="world"
      :data-world="l.name"
      :disabled="moving || level !== 'map' || l.opacity < 0.5"
      :style="{ opacity: l.opacity, transform: `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px)` }"
      @click="map.go('world', l.name as WorldName)"
    >
      <i aria-hidden="true" />{{ l.name }}
    </button>

    <Transition name="fade" mode="out-in">
      <Facts v-if="level === 'world' && !moving" :key="name" :name="name" @land="map.go('ground')" />
    </Transition>

    <button class="back control" @click="back">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" /></svg>
      {{ level === 'map' ? 'Leave the map' : level === 'ground' ? 'Lift off' : 'All worlds' }}
    </button>
    <Transition name="fade">
      <div v-if="level === 'map' && !moving" class="bar">
        <p>Choose a world. Drag to turn, {{ touch ? 'pinch' : 'scroll' }} to zoom.</p>
        <div class="reach">
          <button class="control" :aria-pressed="!outer" @click="map.reach(false)">Inner worlds</button>
          <button class="control" :aria-pressed="outer" @click="map.reach(true)">Outer worlds</button>
        </div>
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.map {
  position: absolute;
  inset: 0;
  z-index: 2;
}
.hand {
  position: absolute;
  inset: 0;
  cursor: grab;
  touch-action: none;
}
.hand:active {
  cursor: grabbing;
}
/* The whole name is the target, and so is the point of light above it. */
.world {
  position: absolute;
  left: 0;
  top: 0;
  translate: -50% -22px;
  padding: 38px 12px 8px;
  line-height: 1;
  text-shadow:
    0 0 6px #000,
    0 0 2px #000;
}
.world:disabled {
  pointer-events: none;
}
.world i {
  position: absolute;
  left: 50%;
  top: 22px;
  width: 30px;
  height: 30px;
  margin: -15px;
  border: 1px solid #ffffffb0;
  border-radius: 50%;
  opacity: 0;
  scale: 0.4;
  transition:
    opacity 0.2s,
    scale 0.35s var(--out);
}
.world:focus-visible i {
  opacity: 1;
  scale: 1;
}
@media (hover: hover) {
  .world:hover i {
    opacity: 1;
    scale: 1;
  }
}
.world:focus-visible {
  outline: none;
}
.back {
  position: absolute;
  left: max(16px, calc(var(--edge) - 22px));
  top: 4vh;
}
.back svg {
  width: 16px;
  margin-left: -6px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
}
.bar {
  position: absolute;
  inset: auto 0 5vh;
  display: grid;
  justify-items: center;
  gap: 14px;
  pointer-events: none;
}
.bar p {
  padding: 0 16px;
  font-size: 1.0625rem;
  line-height: 1.35;
  text-align: center;
  text-shadow:
    0 0 6px #000,
    0 0 2px #000;
}
/* One switch with two sides. The lit side is where you are. */
.reach {
  display: flex;
  padding: 4px;
  border-radius: 999px;
  background: #060a12a6;
  box-shadow: inset 0 0 0 1px #ffffff2e;
  pointer-events: auto;
}
.reach .control {
  min-height: 44px;
  padding: 0 20px;
  background: none;
}
.reach .control[aria-pressed='true'] {
  background: var(--ink);
  color: var(--paper);
}
.fade-enter-active {
  transition:
    opacity 0.7s ease-out,
    transform 0.9s var(--out);
}
.fade-leave-active {
  transition: opacity 0.2s;
}
.fade-enter-from {
  opacity: 0;
  transform: translateY(12px);
}
.fade-leave-to {
  opacity: 0;
}
</style>
