import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { wgslVitePlugin } from '@vgpu/wgsl/loader-vite'

export default defineConfig({ plugins: [vue(), wgslVitePlugin()] })
