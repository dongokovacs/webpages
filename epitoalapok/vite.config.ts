import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

const base = process.env.GITHUB_PAGES === 'true' ? '/webpages/epitoalapok/' : '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Építőalapok',
        short_name: 'Építőalapok',
        description: 'Szakmai gyakorlás és vizsgaszimuláció építőipari eszközökhöz.',
        lang: 'hu',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#f5f7f8',
        theme_color: '#123d52',
        icons: [
          {
            src: `${base}pwa-icon.svg`,
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        navigateFallback: `${base}index.html`,
        globPatterns: ['**/*.{js,css,html,svg,json,woff2}'],
      },
    }),
  ],
})
