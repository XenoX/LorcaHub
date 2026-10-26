import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'
import { execSync } from 'child_process'

// Identifiant unique du build, comparé côté client avec /version.json pour détecter un nouveau déploiement
function resolveBuildId(): string {
  let sha = 'nogit'
  try {
    sha = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    // pas de git disponible (ex: build dans un conteneur)
  }
  return `${sha}-${Date.now()}`
}

const appBuildId = process.argv.includes('build') ? resolveBuildId() : 'dev'

function versionFilePlugin(): Plugin {
  return {
    name: 'lorcahub-version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ buildId: appBuildId }),
      })
    },
  }
}

export default defineConfig({
  define: {
    __APP_BUILD_ID__: JSON.stringify(appBuildId),
  },
  build: {
    assetsInlineLimit: 0, // Désactive l'inline des assets - tous les fichiers sont copiés
  },
  plugins: [
    react(),
    versionFilePlugin(),
    VitePWA({
      registerType: 'prompt',
      // Changer ce filename force la réinstallation du SW pour tous les utilisateurs
      filename: 'sw-v2.js',
      includeAssets: ['favicon.ico', 'robots.txt', 'apple-touch-icon.png'],
      manifest: {
        name: 'LorcaHub - Disney Lorcana TCG',
        short_name: 'LorcaHub',
        description: 'Plateforme en ligne pour Disney Lorcana TCG',
        theme_color: '#111827',
        background_color: '#111827',
        display: 'standalone',
        orientation: 'any',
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
        // Désactiver le précaching - laisser le cache HTTP standard gérer les assets
        // Vite génère des fichiers avec hash (main.abc123.js) donc le cache HTTP suffit
        globPatterns: [],

        // Ne pas précacher index.html - toujours le récupérer du réseau
        navigateFallback: null,

        // Augmente la limite de taille des fichiers pour les logos de sets
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024, // 6 MB (pour les gros logos)

        // Ne jamais mettre en cache les routes d'authentification
        navigateFallbackDenylist: [/^\/api\/auth/],

        // Configuration du cache runtime pour les images externes
        runtimeCaching: [
          {
            // Pages HTML - toujours récupérer du réseau (NetworkFirst)
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'pages-cache',
              networkTimeoutSeconds: 3,
            }
          },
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
            // Cache des images sur Backblaze B2 (images de cartes traduites)
            urlPattern: /^https:\/\/.*\.backblazeb2\.com\/.*\.(jpg|jpeg|png|webp|gif)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'b2-card-images',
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
            // Exclut explicitement les routes d'authentification
            urlPattern: ({url}) => {
              return (url.pathname.startsWith('/api/') && !url.pathname.startsWith('/api/auth'));
            },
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
        enabled: false, // Désactiver le SW en dev pour éviter les warnings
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
      // Proxy for tournament JSON export (public API)
      '^/tournaments/[^/]+/[^/]+\\.json$': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => `/api${path}`,
      },
    },
  },
})
