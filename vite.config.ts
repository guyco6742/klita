import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      manifest: {
        name: 'קליטה לחברות בגזית', short_name: 'קליטה', lang: 'he', dir: 'rtl',
        start_url: '/', display: 'standalone', background_color: '#edf2ea', theme_color: '#17352b',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // בלי אלה גרסה חדשה מחכה עד שכל הלשוניות נסגרות
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ['**/*.{html,js,css,svg,woff2}'],
        globIgnores: ['**/*cyrillic*', '**/*arabic*', '**/*latin-ext*'],
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
})
