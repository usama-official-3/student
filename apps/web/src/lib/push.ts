import { apiFetch } from './api';

export type PushPermission = 'default' | 'granted' | 'denied' | 'unknown';

export type PushPanelStatus =
  | 'unsupported'
  | 'denied'
  | 'server_disabled'
  | 'no_service_worker'
  | 'subscribed'
  | 'browser_only'
  | 'off';

export type PushStatusCopy = {
  status: PushPanelStatus;
  title: string;
  detail: string;
};

export function describePushStatus(input: {
  supported: boolean;
  serviceWorkerReady: boolean;
  permission: PushPermission;
  serverEnabled: boolean;
  browserSubscribed: boolean;
  serverRegistered: boolean;
}): PushStatusCopy {
  if (!input.supported) {
    return {
      status: 'unsupported',
      title: 'Not supported in this browser',
      detail: 'This browser cannot receive Web Push. In-app notifications still work.',
    };
  }
  if (input.permission === 'denied') {
    return {
      status: 'denied',
      title: 'Notifications are blocked',
      detail: 'The browser denied notification permission. In-app notifications still work.',
    };
  }
  if (!input.serverEnabled) {
    const workerNote = input.serviceWorkerReady
      ? ''
      : ' This session also has no service worker, so a browser subscription cannot be created here.';
    return {
      status: 'server_disabled',
      title: 'Push is off on this server',
      detail: `Browser push is turned off until the server is configured.${workerNote} In-app notifications still work.`,
    };
  }
  if (!input.serviceWorkerReady) {
    return {
      status: 'no_service_worker',
      title: 'Service worker is not active',
      detail:
        'Push uses the installed app or a production preview. This session has no service worker, so push is not on.',
    };
  }
  if (input.browserSubscribed && input.serverRegistered) {
    return {
      status: 'subscribed',
      title: 'Push is on for this browser',
      detail: 'This browser is subscribed and the server has registered it for this account.',
    };
  }
  if (input.browserSubscribed) {
    return {
      status: 'browser_only',
      title: 'Not registered with the server',
      detail:
        'This browser has a local push subscription, but the server has not registered it for this account. Push is not on.',
    };
  }
  return {
    status: 'off',
    title: 'Push is off',
    detail:
      'Turn it on to ask this browser for permission and register the subscription with the server.',
  };
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

export function pushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function readCurrentPushEndpoint(): Promise<string | null> {
  if (!pushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return null;
  const subscription = await registration.pushManager.getSubscription();
  return subscription?.endpoint ?? null;
}

export async function unsubscribeLocalPush(): Promise<void> {
  if (!pushSupported()) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (subscription) await subscription.unsubscribe();
}

export async function fetchPushConfig(accessToken: string): Promise<{
  enabled: boolean;
  publicKey: string | null;
}> {
  return apiFetch('/notifications/push/vapid-public-key', { accessToken });
}

export async function fetchPushRegistration(
  accessToken: string,
  endpoint: string | null,
): Promise<{ enabled: boolean; registered: boolean }> {
  return apiFetch('/notifications/push/status', {
    method: 'POST',
    accessToken,
    body: JSON.stringify(endpoint ? { endpoint } : {}),
  });
}

/** Best-effort device cleanup. Never throws. */
export async function clearPushOnLogout(accessToken: string | null): Promise<void> {
  let endpoint: string | null = null;
  try {
    endpoint = await readCurrentPushEndpoint();
  } catch {
    endpoint = null;
  }
  if (accessToken && endpoint) {
    try {
      await apiFetch<void>('/notifications/push/unsubscribe', {
        method: 'DELETE',
        accessToken,
        body: JSON.stringify({ endpoint }),
      });
    } catch {
      /* logout continues */
    }
  }
  try {
    await unsubscribeLocalPush();
  } catch {
    /* logout continues */
  }
}

export async function currentPushEndpointForLogout(): Promise<string | undefined> {
  try {
    return (await readCurrentPushEndpoint()) ?? undefined;
  } catch {
    return undefined;
  }
}
