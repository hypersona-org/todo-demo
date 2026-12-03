import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { clientDocument } from './scripts/client-document.mjs'

// BASE_PATH is set by the Pages workflow, so the app works at https://hypersona-org.github.io/todo-demo/.
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  build: { target: 'es2022' },
  plugins: [
    clientDocument('Todo (Demo)'),
    VitePWA({
      // Installable, and the app shell opens offline. Only the build's own files and the fonts are cached: the data
      // lives in the person's Hypersona and syncs on its own, so no request to Hypersona goes through the cache.
      // A new version waits until the app is next opened, so it never reloads the page in the middle of a sign-in.
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'To-dos, no backend', short_name: 'To-dos', description: 'To-dos stored in your own Hypersona. No backend, and it works offline.',
        theme_color: '#fafaf9', background_color: '#fafaf9', display: 'standalone', start_url: '.', scope: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The demos share the github.io origin, so each app names its own caches.
        cacheId: 'todo-demo',
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: 'index.html',
        runtimeCaching: [
          { urlPattern: /^https:\/\/fonts\.googleapis\.com\//, handler: 'StaleWhileRevalidate', options: { cacheName: 'todo-demo-font-styles' } },
          { urlPattern: /^https:\/\/fonts\.gstatic\.com\//, handler: 'CacheFirst',
            options: { cacheName: 'todo-demo-font-files', expiration: { maxEntries: 20, maxAgeSeconds: 365 * 24 * 3600 }, cacheableResponse: { statuses: [0, 200] } } },
        ],
      },
    }),
  ],
})
