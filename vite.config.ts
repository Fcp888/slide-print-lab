import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { cpSync } from 'node:fs'
import { resolve } from 'node:path'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'local-pdf-resources',
      configResolved() {
        for (const key of ['cmaps', 'standard_fonts', 'wasm', 'iccs', 'LICENSE']) {
          const target = resolve('public/pdfjs', key)
          cpSync(resolve('node_modules/pdfjs-dist', key), target, { recursive: true })
        }
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/pdfjs-dist/')) return 'reader'
          if (id.includes('/pdf-lib/') || id.includes('/@pdf-lib/') || id.includes('/pako/'))
            return 'writer'
        },
      },
    },
  },
})
