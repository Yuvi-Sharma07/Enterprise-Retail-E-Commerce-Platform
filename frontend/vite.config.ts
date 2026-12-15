import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // The GitHub Pages demo is served from /<repo>/; everything else from the root.
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // Keep React in its own long-cached chunk; the charts library is split off
        // automatically with the lazily loaded dashboards.
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
})
