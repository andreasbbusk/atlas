<script setup lang="ts">
defineProps<{ shown: boolean }>()
defineEmits<{ roam: []; again: [] }>()

// The button leans towards the pointer.
function lean(event: PointerEvent) {
  const button = event.currentTarget as HTMLElement
  const box = button.getBoundingClientRect()
  const [x, y] =
    event.type === 'pointerleave'
      ? [0, 0]
      : [(event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5]
  button.style.translate = `${(x * 12).toFixed(1)}px ${(y * 8).toFixed(1)}px`
}
</script>

<template>
  <section class="ending" :class="{ shown }" :inert="!shown">
    <p>For now, it is our turn.</p>
    <div class="next">
      <button class="roam control main" @click="$emit('roam')" @pointermove="lean" @pointerleave="lean">
        <i aria-hidden="true" />Explore the map
      </button>
      <button class="control" @click="$emit('again')">Watch it again</button>
    </div>
    <details>
      <summary>Sources</summary>
      <p>
        The missions, distances and figures are real. Jezero crater is mapped by
        <a href="https://astrogeology.usgs.gov/search/map/mars_2020_terrain_relative_navigation_ctx_dtm_mosaic"
          >USGS and NASA</a
        >, and the rover is <a href="https://github.com/nasa/NASA-3D-Resources">NASA’s own model</a>. The Milky Way is
        by <a href="https://svs.gsfc.nasa.gov/4851">NASA’s Scientific Visualization Studio</a>, the Atlantic is one day
        in 2023 seen from
        <a href="https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api"
          >a NASA and NOAA satellite</a
        >, the planets and the Moon by
        <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a>
        (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), scans of sand and rock by
        <a href="https://polyhaven.com/">Poly Haven</a>. Imagined: the ground, clouds and lightning of Venus, the finest
        detail on Mars, the rover’s exact path and the dust devil, the size of the spots on the rock (the real ones are
        millimetres across), and how far the zone moves outward: in a billion years the Sun grows about 10% brighter,
        and the real step is smaller.
      </p>
    </details>
  </section>
</template>

<style scoped>
/* The sky over the horizon holds the answer. */
.ending {
  position: absolute;
  inset: 0;
  text-align: center;
  transition: opacity 1.4s ease-out 0.2s;
}
.ending:not(.shown) {
  opacity: 0;
  visibility: hidden;
  transition:
    opacity 0.35s,
    visibility 0s 0.35s;
}
.ending > p {
  position: absolute;
  inset: 11vh var(--edge) auto;
  font-size: clamp(2.25rem, 5.1vw, 6.25rem);
  font-weight: var(--title);
  line-height: 1.1;
  letter-spacing: -0.045em;
  text-wrap: balance;
  text-shadow: var(--shade);
}
/* The words come up with the light, and the way on after them. */
.ending > p,
.next,
details {
  opacity: 0;
  transition:
    opacity 1.8s ease-out var(--wait),
    transform 1.8s var(--out) var(--wait);
}
.ending > p {
  --wait: 0.3s;
  transform: translateY(12px);
}
.next {
  --wait: 2.6s;
  transform: translateY(16px);
}
details {
  --wait: 3.4s;
}
.ending.shown > p,
.shown .next,
.shown details {
  opacity: 1;
  transform: none;
}
.next {
  position: absolute;
  inset: auto 0 8vh;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 18px;
  align-items: center;
  pointer-events: none;
}
.next button {
  pointer-events: auto;
}
/* White clouds lie behind it. */
.next button:not(.main) {
  background: #0b0b0dd9;
}

/* A small world goes round the way on. */
@property --turn {
  syntax: '<angle>';
  inherits: true;
  initial-value: 0deg;
}
.roam {
  position: relative;
  animation: orbit 7s linear infinite;
  transition:
    background 0.2s,
    translate 0.5s var(--out),
    scale 0.2s var(--out);
}
@keyframes orbit {
  to {
    --turn: 360deg;
  }
}
.roam i {
  position: absolute;
  inset: -7px;
  padding: 2px;
  border-radius: inherit;
  background: conic-gradient(from calc(var(--turn) + 90deg), #ffffff30 0 55%, #ffffffb0 97%, #fff 99.5%, #ffffff30);
  mask:
    linear-gradient(#000 0 0) content-box exclude,
    linear-gradient(#000 0 0);
  pointer-events: none;
}
details {
  position: absolute;
  left: var(--edge);
  bottom: 3vh;
  max-width: 40rem;
  text-align: left;
  font-size: 0.9375rem;
  line-height: 1.5;
}
summary {
  width: fit-content;
  padding: 12px 0;
  cursor: pointer;
  list-style: none;
  text-shadow:
    0 0 3px #000a,
    0 0 14px #0009;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.3em;
}
summary::-webkit-details-marker {
  display: none;
}
details p {
  position: absolute;
  bottom: 100%;
  z-index: 1;
  width: calc(43vw - 7.5rem);
  padding: 1.1em 1.3em;
  border-radius: 12px;
  background: #0b0b0d;
  color: #e0e5ef;
  text-shadow: none;
  text-wrap: pretty;
}
@media (aspect-ratio < 1.15) {
  .next {
    flex-direction: column;
  }
  details p {
    width: 86vw;
  }
}
</style>
