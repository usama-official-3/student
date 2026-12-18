# StudentOS Progressive Web App

StudentOS is an installable PWA built on the existing React/Vite web app. This document covers architecture, offline behavior, notifications, testing, and known limits.

Related: [web-push.md](./web-push.md)

## Status of PWA work

| Phase | Topic | Status |
|-------|-------|--------|
| 0 | Audit | Complete |
| 1 | Manifest, icons, SW, install UX | Complete |
| 2 | Mobile shell polish | Complete |
| 3 | Notifications (Track A in-app + Track B Web Push infra) | Complete |
| 5 | Status / network / battery / sync honesty | Complete |
| 6 | Offline shell + offline.html | Complete |
| 7–8 | Error boundary, 404, splash, lazy heavy routes | Complete |
| 9 | Playwright PWA checks + unit helpers | Complete |
| 10 | This doc + CI verify script | Complete |

Product roadmap Phases **15–16** (production MySQL deploy / final acceptance) are separate and still blocked on owner approval + database vendor.

## Architecture

- **Plugin:** `vite-plugin-pwa` (`generateSW`, `registerType: 'prompt'`)
- **Manifest:** generated into `dist/manifest.webmanifest` (name StudentOS, standalone, theme `#0d9488`)
- **Icons:** `apps/web/public/icons/` including maskable + Apple touch
- **Service worker:** `dist/sw.js` with Workbox precache of static assets
- **Push handlers:** `public/push-handlers.js` imported via `workbox.importScripts` (does not call `skipWaiting`)
- **Updates:** `PwaUpdateBanner` requires user Reload; `SKIP_WAITING` is message-gated
- **Install:** `PwaInstallPrompt` uses `beforeinstallprompt` where available; iOS gets manual instructions

## Offline behavior

**Works offline (after a successful visit/build cache):**

- App shell / static JS/CSS/icons
- Marketing HTML routes that were precached
- Dedicated `offline.html` fallback page

**Requires network:**

- All authenticated API calls (`/api`, `/api/v1`, port 4000) — **NetworkOnly**, never cached
- Login, grades, attendance writes, notes sync, AI, push subscribe

There is **no** offline write queue. Failed requests surface honest errors; sync status shows last successful server response only.

## Device status

- Online/offline banner + authenticated device status strip
- Battery shown **only** when Battery Status API exists
- Sync label: Syncing / Last synced / Sync error / Offline — never claims pending queues that do not exist

## Notifications

- In-app bell + SSE + polling remain primary
- Browser push infrastructure is implemented but **disabled** until `PUSH_ENABLED=true` and VAPID keys are set (see [web-push.md](./web-push.md))
- Security page never claims push is on unless browser subscription **and** server registration both succeed

## Environment

Web:

- `VITE_API_BASE_URL` (optional) — API origin for production builds

API (push):

- `PUSH_ENABLED=false` by default
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`

Never put `VAPID_PRIVATE_KEY` in `VITE_*` or frontend code.

## HTTPS / install requirements

- Installable PWAs and Web Push require HTTPS (or `localhost` for development)
- iOS Web Push works only for Home Screen apps on iOS 16.4+, not Safari tabs
- Vite `dev` now registers a development service worker (`devOptions.enabled: true`) so Chrome can offer one-click install on `localhost:5173`
- If install still does not appear, hard-refresh (Ctrl+Shift+R) or use `http://localhost:4173/` (production preview SW)
- iOS cannot one-click install from Chrome; use Safari → Share → Add to Home Screen

## Testing

```bash
npm run typecheck -w @studentos/web
npm run test -w @studentos/web
npm run build -w @studentos/web
node apps/web/scripts/verify-pwa.mjs
npm run test:e2e -w @studentos/e2e
```

Playwright covers manifest/icons/SW/offline.html and a Security push-settings honesty check. Real Android/iOS install prompts, Home Screen add, and OS notification permission UI still need manual device verification.

## CI

After web build, CI runs `node apps/web/scripts/verify-pwa.mjs` to assert manifest, icons, `sw.js` markers, `offline.html`, and `push-handlers.js`.

## Known limitations

- Full offline editing is intentionally not implemented
- Push delivery is off without VAPID configuration
- Prisma push migration is prepared but not applied while `DATABASE_URL` is unset
- Pre-existing `marketing.isolation` unit assertion false positive remains untouched
- Boards/PDF lint noise is pre-existing and out of PWA scope
