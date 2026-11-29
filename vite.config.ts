/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// base: './' — сайт работает и в корне домена, и в подпапке GitHub Pages.
// Маршруты — через hash (#/...), поэтому серверу не нужны правила для SPA.
export default defineConfig({
  base: './',
  build: {
    // Основной файл ≈190 КБ в gzip: React и React Aria (доступные контролы). Он кешируется
    // для работы без сети; карта, куратор, отчёт и печать вынесены в отдельные файлы.
    chunkSizeWarningLimit: 800,
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'img/**/*.{svg,webp}'],
      manifest: {
        name: 'Ясная покупка',
        short_name: 'Ясная покупка',
        description: 'От рецепта к покупке по продуктовому сертификату: список, магазин, касса.',
        lang: 'ru',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#eef1f5',
        theme_color: '#eef1f5',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
        // Картинки Telegram-бота приложению офлайн не нужны.
        globIgnores: ['tg/**'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // Магазины (около 1 МБ) не грузим заранее: только когда человек открыл «Где купить».
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith('/data/stores.json'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'stores' },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    setupFiles: ['src/test/setup.ts'],
  },
})
