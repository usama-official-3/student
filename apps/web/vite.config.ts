import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: [
        'icons/favicon-16.png',
        'icons/favicon-32.png',
        'icons/apple-touch-icon.png',
        'icons/icon.svg',
        'robots.txt',
        'offline.html',
        'push-handlers.js',
      ],
      manifest: {
        name: 'StudentOS',
        short_name: 'StudentOS',
        description:
          'Organize courses, grades, attendance, and adaptive study plans in one student-owned academic workspace.',
        lang: 'en',
        dir: 'ltr',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#eef2f7',
        theme_color: '#0d9488',
        categories: ['education', 'productivity'],
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Dashboard',
            short_name: 'Home',
            description: 'Open your academic overview',
            url: '/app',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Courses',
            short_name: 'Courses',
            description: 'Browse your courses',
            url: '/app/courses',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Calendar',
            short_name: 'Calendar',
            description: 'View academic calendar',
            url: '/app/calendar',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Notes',
            short_name: 'Notes',
            description: 'Open your notes',
            url: '/app/notes',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
      },
      workbox: {
        // Push and notification clicks only. This file must not call skipWaiting.
        importScripts: ['/push-handlers.js'],
        // Main app chunk currently exceeds Workbox's 2 MiB default (Phase 8 can split).
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // Precache built app shell + static assets only.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff2,jpg,jpeg}'],
        navigateFallback: '/index.html',
        // Never treat API or auth endpoints as SPA navigations.
        navigateFallbackDenylist: [/^\/api/, /\/api\/v1\//],
        runtimeCaching: [
          {
            // Authenticated API + any /api traffic: network only (never cache private data).
            urlPattern: ({ url }) =>
              url.pathname.startsWith('/api') || url.pathname.includes('/api/v1/'),
            handler: 'NetworkOnly',
          },
          {
            // Cross-origin API host (local/dev defaults to localhost:4000).
            urlPattern: ({ url }) =>
              url.port === '4000' ||
              /\/api\/v1\//.test(url.pathname) ||
              url.hostname.includes('api.'),
            handler: 'NetworkOnly',
          },
          {
            // Google Fonts — cacheable, non-sensitive.
            urlPattern: ({ url }) =>
              url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'studentos-fonts',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
        ],
      },
      // Enable SW in Vite so Chrome can offer one-click install on localhost:5173.
      // Production/preview still use the generated Workbox SW.
      devOptions: {
        enabled: true,
        navigateFallback: 'index.html',
        suppressWarnings: true,
      },
    }),
  ],
  server: {
    port: 5173,
  },
  test: {
    environment: 'node',
  },
});
