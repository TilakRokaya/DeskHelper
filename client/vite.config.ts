import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Set by browser tests (e2e/playwright.config.ts) to reach their own API server
const testApiUrl = process.env.API_URL

// https://vite.dev/config/
export default defineConfig({
  // Vite allows one dev server per cache folder, so tests need their own to run alongside `bun run dev`
  cacheDir: testApiUrl ? 'node_modules/.vite-e2e' : undefined,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': testApiUrl ?? 'http://localhost:3000',
    },
  },
})
