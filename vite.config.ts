import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'MuscleQuiz — 3D Gym Anatomy',
        short_name: 'MuscleQuiz',
        description:
          'Interactive 3D gym muscle spaced-repetition trainer and anatomical atlas (EN / PL).',
        theme_color: '#0b0e14',
        background_color: '#0b0e14',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        icons: [
          {
            src: 'favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        globIgnores: ['draco/**'],
        runtimeCaching: [
          {
            urlPattern: /draco\/.*\.(wasm|js)(\?.*)?$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'muscle-quiz-draco-v1',
              expiration: {
                maxEntries: 8,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /icons\/exercises\/.*\.(webp|png|svg)(\?.*)?$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'muscle-quiz-exercise-icons-v1',
              expiration: {
                maxEntries: 120,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  optimizeDeps: {
    include: ['three', 'three/webgpu'],
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/build/three.webgpu')) {
            return 'three-webgpu'
          }
          if (id.includes('node_modules/three')) {
            return 'three-vendor'
          }
        },
      },
    },
  },
})
