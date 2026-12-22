import { defineConfig } from 'vite-plus'
import vue from '@vitejs/plugin-vue'
import { wgslVitePlugin } from '@vgpu/wgsl/loader-vite'

// The scrolling tour is on its way out, so it keeps the shape it has.
const tour = [
  'src/App.vue',
  'src/styles.css',
  'src/components/**',
  'src/composables/**',
  'src/core/**',
  'tests/unit/{flight,journey,textures}.test.mjs',
  'tests/browser/tour.test.mjs',
]

export default defineConfig({
  plugins: [vue(), wgslVitePlugin()],
  fmt: { printWidth: 120, singleQuote: true, semi: false, ignorePatterns: tour },
  lint: { categories: { correctness: 'error' }, ignorePatterns: tour },
})
