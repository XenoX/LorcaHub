import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'robots.txt', 'apple-touch-icon.png'],
      manifest: {
        name: 'LorcaHub - Disney Lorcana TCG',
        short_name: 'LorcaHub',
        description: 'Plateforme en ligne pour Disney Lorcana TCG',
        theme_color: '#1a1a2e',
        background_color: '#0f0f1a',
        display: 'standalone',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      },
      workbox: {
        // Cache des assets statiques (JS, CSS, fonts)
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],

        // Configuration du cache runtime pour les images externes
        runtimeCaching: [
          {
            // Cache des images de cartes de Ravensburger API
            urlPattern: /^https:\/\/api\.lorcana\.ravensburger\.com\/images\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'lorcana-card-images',
              expiration: {
                maxEntries: 500, // Maximum 500 images en cache
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 jours
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            // Cache des images de lorcanajson.org (au cas où)
            urlPattern: /^https:\/\/lorcanajson\.org\/.*\.(jpg|jpeg|png|webp|gif)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'lorcana-card-images',
              expiration: {
                maxEntries: 500,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 jours
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            // Cache des appels API avec stratégie Network First
            urlPattern: /^http:\/\/localhost:3000\/api\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 5 * 60, // 5 minutes
              },
              networkTimeoutSeconds: 10
            }
          }
        ],

        // Nettoyer les anciens caches
        cleanupOutdatedCaches: true,

        // Ignorer les paramètres de requête pour les images
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/]
      },

      devOptions: {
        enabled: true, // Activer le SW en dev pour tester
        type: 'module'
      }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        ws: true,
      },
    },
  },
})
