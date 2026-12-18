import { useCallback, useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { Button } from './ui';
import { apiFetch } from '../lib/api';
import {
  describePushStatus,
  fetchPushConfig,
  fetchPushRegistration,
  pushSupported,
  readCurrentPushEndpoint,
  unsubscribeLocalPush,
  urlBase64ToUint8Array,
  type PushPanelStatus,
} from '../lib/push';

type Props = {
  accessToken: string | null;
};

export function PushNotificationsCard({ accessToken }: Props) {
  const [status, setStatus] = useState<PushPanelStatus | 'loading'>('loading');
  const [title, setTitle] = useState('Checking browser push');
  const [detail, setDetail] = useState('Looking up this browser and the server configuration.');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const supported = pushSupported();
    const permission = supported ? Notification.permission : 'unknown';
    let serviceWorkerReady = false;
    let endpoint: string | null = null;
    if (supported) {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        serviceWorkerReady = Boolean(registration);
        endpoint = await readCurrentPushEndpoint();
      } catch {
        serviceWorkerReady = false;
        endpoint = null;
      }
    }

    let serverEnabled = false;
    let serverRegistered = false;
    if (accessToken) {
      try {
        const config = await fetchPushConfig(accessToken);
        serverEnabled = config.enabled;
        if (endpoint) {
          const registration = await fetchPushRegistration(accessToken, endpoint);
          serverEnabled = registration.enabled;
          serverRegistered = registration.registered;
        }
      } catch {
        serverEnabled = false;
        serverRegistered = false;
      }
    }

    const copy = describePushStatus({
      supported,
      serviceWorkerReady,
      permission,
      serverEnabled,
      browserSubscribed: Boolean(endpoint),
      serverRegistered,
    });
    setStatus(copy.status);
    setTitle(copy.title);
    setDetail(copy.detail);
  }, [accessToken]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function onEnable() {
    if (!accessToken) return;
    setBusy(true);
    setActionError(null);
    try {
      const config = await fetchPushConfig(accessToken);
      if (!config.enabled || !config.publicKey) {
        await refresh();
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        await refresh();
        return;
      }
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(config.publicKey) as BufferSource,
      });
      const json = subscription.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) {
        throw new Error('The browser did not return a complete push subscription.');
      }
      await apiFetch('/notifications/push/subscribe', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
        }),
      });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not enable push');
    } finally {
      setBusy(false);
      await refresh();
    }
  }

  async function onDisable() {
    if (!accessToken) return;
    setBusy(true);
    setActionError(null);
    try {
      const endpoint = await readCurrentPushEndpoint();
      if (endpoint) {
        try {
          await apiFetch<void>('/notifications/push/unsubscribe', {
            method: 'DELETE',
            accessToken,
            body: JSON.stringify({ endpoint }),
          });
        } catch (error) {
          setActionError(
            error instanceof Error
              ? error.message
              : 'The server could not remove this device. It may still be registered.',
          );
        }
      }
      try {
        await unsubscribeLocalPush();
      } catch {
        setActionError((current) => current ?? 'This browser could not remove its local subscription.');
      }
    } finally {
      setBusy(false);
      await refresh();
    }
  }

  const canEnable = status === 'off' || status === 'browser_only';
  const canDisable = status === 'subscribed' || status === 'browser_only';

  return (
    <section className="push-settings" aria-labelledby="push-settings-title">
      <h2 id="push-settings-title" className="app-page-card-title">
        <Bell size={16} aria-hidden /> Browser notifications
      </h2>
      <p className="push-settings-status" data-push-status={status} role="status">
        <strong>{title}.</strong> {detail}
      </p>
      <p className="muted push-settings-note">
        On iPhone and iPad, Web Push is delivered only to a Home Screen app on iOS 16.4 or later,
        not to a Safari tab. Permission is requested only after you choose Enable.
      </p>
      {actionError ? (
        <p className="push-settings-error" role="alert">
          {actionError}
        </p>
      ) : null}
      <div className="push-settings-actions">
        <Button type="button" onClick={() => void onEnable()} disabled={!canEnable || busy}>
          {busy ? 'Working…' : 'Enable on this browser'}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => void onDisable()}
          disabled={!canDisable || busy}
        >
          Turn off this browser
        </Button>
      </div>
    </section>
  );
}
