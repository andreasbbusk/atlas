import { defineConfig } from 'vite-plus'
import vue from '@vitejs/plugin-vue'
import { wgslVitePlugin } from '@vgpu/wgsl/loader-vite'

export default defineConfig({
  plugins: [vue(), wgslVitePlugin()],
  fmt: { printWidth: 120, singleQuote: true, semi: false },
  lint: { categories: { correctness: 'error' } },
})
