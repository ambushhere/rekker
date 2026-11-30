import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // GitHub Pages serves the site under /<repo>/; the workflow sets BASE_PATH
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  optimizeDeps: { exclude: ['maplibre-gl'] }, // its module worker breaks when pre-bundled
  server: { port: 5173, strictPort: true, proxy: { '/api': 'http://localhost:8787' } },
})
