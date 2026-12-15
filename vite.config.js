import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { rmSync } from 'node:fs'

// Local-only pages (Lucas, 15.12.2026): kept in public/ and on the dev server, but never
// copied into dist/, so lucasmaher.com does not serve them.
const LOCAL_ONLY = ['kaffeemaschine2d.html', 'kaffeemaschine', 'videos/kaffeemaschine', 'images/cybercoffee']

export default defineConfig({
  appType: 'mpa',
  plugins: [{
    name: 'local-only-pages',
    apply: 'build',
    closeBundle() {
      for (const p of LOCAL_ONLY) rmSync(resolve(import.meta.dirname, 'dist', p), { recursive: true, force: true })
    },
  }],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        galleryBaked: resolve(import.meta.dirname, 'gallery-baked.html'),
        gallery1: resolve(import.meta.dirname, 'gallery-1.html'),
        gallery4: resolve(import.meta.dirname, 'gallery-4.html'),
        galleryColourCheck: resolve(import.meta.dirname, 'gallery-colour-check.html'),
      },
    },
  },
})
