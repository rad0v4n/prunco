import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// The app handles a FIO key, so the built page may only talk to itself and FIO.
// Not applied in dev, where Vite injects inline scripts.
const csp: Plugin = {
  name: 'prunco-csp',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' https://rest.fnar.net; object-src 'none'; base-uri 'self'",
      },
      injectTo: 'head-prepend',
    },
  ],
}

export default defineConfig({
  base: '/prunco/',
  plugins: [react(), csp],
  build: { outDir: 'dist', emptyOutDir: true },
})
