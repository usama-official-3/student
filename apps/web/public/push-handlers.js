/* StudentOS push handlers. Loaded by the generated Workbox service worker.
   Do not call skipWaiting or change caching from this file. */
self.addEventListener('push', (event) => {
  let title = 'StudentOS';
  let body = '';
  let href = '/app';
  let notificationId = '';

  try {
    const parsed = event.data ? event.data.json() : null;
    if (parsed && typeof parsed === 'object') {
      if (typeof parsed.title === 'string' && parsed.title) title = parsed.title;
      if (typeof parsed.body === 'string') body = parsed.body;
      if (typeof parsed.href === 'string') href = parsed.href;
      if (typeof parsed.notificationId === 'string') notificationId = parsed.notificationId;
    }
  } catch {
    /* malformed payloads still show a generic notification */
  }

  const target = safeAppPath(href);
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      data: { href: target, notificationId },
      tag: notificationId || 'studentos',
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const raw =
    event.notification.data && typeof event.notification.data.href === 'string'
      ? event.notification.data.href
      : '/app';
  const target = safeAppPath(raw);
  event.waitUntil(openAppPath(target));
});

function safeAppPath(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) {
    return '/app';
  }
  return value;
}

async function openAppPath(target) {
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const client of clients) {
    if ('focus' in client) {
      if (typeof client.navigate === 'function') {
        try {
          await client.navigate(target);
        } catch {
          /* focus the existing window even if navigation fails */
        }
      }
      return client.focus();
    }
  }
  if (self.clients.openWindow) {
    return self.clients.openWindow(target);
  }
  return undefined;
}
