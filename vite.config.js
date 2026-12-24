import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const root = import.meta.dirname

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // The Christmas card is its own page rather than a route of the app, so
      // it skips the site's scripts and gets its own title and link preview.
      input: {
        main: resolve(root, 'index.html'),
        'christmas-card': resolve(root, 'christmas-card/index.html'),
      },
    },
  },
})
