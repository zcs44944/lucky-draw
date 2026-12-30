import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  base: '/lucky-draw/',
  plugins: [
    vue(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'pwa-192.png', 'pwa-512.png'],
      manifest: {
        name: 'LuckyDraw · 年会抽奖工具',
        short_name: 'LuckyDraw',
        description: '零后端、本地优先、透明可审计的年会/活动抽奖工具',
        theme_color: '#0b1a38',
        background_color: '#030a1e',
        display: 'standalone',
        start_url: '/lucky-draw/',
        icons: [
          { src: '/lucky-draw/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/lucky-draw/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,woff2}'],
        navigateFallback: '/lucky-draw/index.html',
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
    globals: false,
    setupFiles: ['./tests/setup.ts'],
  },
})
