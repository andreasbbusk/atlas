<script setup lang="ts">
import { ref } from 'vue'
import Film from './film/Film.vue'
import Unsupported from './film/Unsupported.vue'

// The film is drawn with WebGPU. There is no lesser version of it.
const works = ref('gpu' in navigator)
</script>

<template>
  <Film v-if="works" @fail="works = false" />
  <Unsupported v-else />
</template>
