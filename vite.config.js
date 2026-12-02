import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import seo from './scripts/vite-plugin-seo.js'
import articlesMeta from './scripts/vite-plugin-articles-meta.js'

export default defineConfig({
  plugins: [react(), tailwindcss(), articlesMeta(), seo()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { port: 5173 },
  // Three.js ships as its own lazy chunk (~135 kB gzip); silence the size warning for it.
  build: { chunkSizeWarningLimit: 600 },
})
