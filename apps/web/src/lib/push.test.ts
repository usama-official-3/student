import { describe, expect, it } from 'vitest';
import { describePushStatus, urlBase64ToUint8Array } from './push';

describe('describePushStatus', () => {
  it('stays honest about unsupported, denied, and server-disabled states', () => {
    expect(
      describePushStatus({
        supported: false,
        serviceWorkerReady: false,
        permission: 'default',
        serverEnabled: false,
        browserSubscribed: false,
        serverRegistered: false,
      }).status,
    ).toBe('unsupported');

    expect(
      describePushStatus({
        supported: true,
        serviceWorkerReady: true,
        permission: 'denied',
        serverEnabled: true,
        browserSubscribed: false,
        serverRegistered: false,
      }).status,
    ).toBe('denied');

    expect(
      describePushStatus({
        supported: true,
        serviceWorkerReady: true,
        permission: 'default',
        serverEnabled: false,
        browserSubscribed: false,
        serverRegistered: false,
      }).status,
    ).toBe('server_disabled');
  });

  it('requires both browser subscription and server registration for subscribed', () => {
    expect(
      describePushStatus({
        supported: true,
        serviceWorkerReady: true,
        permission: 'granted',
        serverEnabled: true,
        browserSubscribed: true,
        serverRegistered: false,
      }).status,
    ).toBe('browser_only');

    expect(
      describePushStatus({
        supported: true,
        serviceWorkerReady: true,
        permission: 'granted',
        serverEnabled: true,
        browserSubscribed: true,
        serverRegistered: true,
      }).status,
    ).toBe('subscribed');
  });

  it('decodes VAPID public keys without padding', () => {
    const bytes = urlBase64ToUint8Array('AQID');
    expect(Array.from(bytes)).toEqual([1, 2, 3]);
  });
});
