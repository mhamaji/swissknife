import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Relative asset paths so the build works under /hamaji-tools/ on GitHub Pages
  // (routing is hash-based, so every page is served from index.html).
  base: './',
})
