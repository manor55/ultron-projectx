import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Use relative base "./" so builds work cleanly on BOTH Cloudflare Pages
// (https://jarvis-p003.pages.dev) AND GitHub Pages subpaths!
export default defineConfig({
  base: './',
  plugins: [react()],
})
