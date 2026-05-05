import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
// GitHub Pages 部署路徑（與 repo 名稱一致）
const base = '/Qiantao-POS/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192x192.png', 'icons/icon-512x512.png'],
      manifest: {
        name: '作伙來 POS',
        short_name: '作伙來 POS',
        description: '作伙來複合式餐館 POS 系統',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        orientation: 'landscape',
        scope: base,
        start_url: base,
        icons: [
          {
            src: 'icons/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        // 預快取所有打包後的靜態資源
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        // 執行時期快取策略
        runtimeCaching: [
          {
            // 靜態資源：Cache First
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|woff|woff2|eot|ttf|otf)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'static-assets',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 天
              },
            },
          },
        ],
      },
    }),
  ],
  server: {
    host: true,  // 對外開放，讓同區網裝置（平板）可連線
  },
})
