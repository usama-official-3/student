# StudentOS Web Push

Browser Web Push is implemented behind a server kill switch. With the current local defaults it stays off.

## Current local state

- `AUTH_STORE=memory`
- `DATABASE_URL` unset
- `PUSH_ENABLED=false` (or unset, which also keeps push off)
- Prisma migration `20261207140000_push_subscriptions` is prepared but **not applied**
- No VAPID keys are generated or committed

In-app notifications, SSE, polling, mark-read, mark-all, and deep links work without push.

## Enable push later (server)

1. Generate VAPID keys on a trusted machine (do not commit the private key):

```bash
npx web-push generate-vapid-keys
```

2. Put these values only in `apps/api/.env` (never in `VITE_*` or the web app):

```env
PUSH_ENABLED=true
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:you@example.com
```

3. Restart the API process so `config.ts` reloads.

4. Use HTTPS (or localhost) and a registered service worker. Vite HMR (`npm run dev`) does not register a service worker; use a production build / preview, or an installed PWA.

Push is reported as enabled only when:

- the browser supports Push / Notifications
- permission is granted
- a service worker is active
- the browser subscription exists
- the server has registered that endpoint for the signed-in account
- `PUSH_ENABLED=true` and all three VAPID values are present

## Apply the Prisma migration later

Only after a real MySQL `DATABASE_URL` is configured:

1. Back up first (never reset or drop the database):

```powershell
mysqldump --host=HOST --port=PORT --user=USER --password --single-transaction --routines --triggers DATABASE_NAME > D:\backups\studentos-before-push-subscriptions.sql
```

2. From `apps/api`:

```bash
npx prisma migrate deploy
```

The migration only creates `push_subscriptions`. It does not alter `notifications`.

3. Set `AUTH_STORE=prisma` when you intentionally switch persistence to MySQL.

Account soft-delete still requires the explicit `deleteAllForUser` cleanup in auth (already implemented), because soft-delete does not fire SQL `ON DELETE CASCADE`.

## Safety notes

- Never log endpoints, `p256dh`, `auth`, or private notification bodies.
- Never expose `VAPID_PRIVATE_KEY` to frontend code, logs, or Git.
- An endpoint owned by another account is rejected (`409 ENDPOINT_OWNED`); it is not reassigned.
- Logout always succeeds even if push unsubscribe fails.
- Push send failures never roll back notification creation.
- Expired endpoints (`404` / `410`) are removed from the store.
- Workbox API `NetworkOnly` rules and prompt-based SW updates are unchanged. `public/push-handlers.js` only handles `push` and `notificationclick`.
