import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearInstallDismiss,
  dismissInstallPrompt,
  getInstallPlatform,
  isInstallDismissedRecently,
  isStandaloneDisplay,
} from './installState';

describe('installState', () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    });
  });

  afterEach(() => {
    clearInstallDismiss();
    vi.unstubAllGlobals();
  });

  it('reports a platform string', () => {
    const platform = getInstallPlatform();
    expect(['ios', 'android', 'desktop', 'unknown']).toContain(platform);
  });

  it('does not treat node test env as standalone', () => {
    expect(isStandaloneDisplay()).toBe(false);
  });

  it('tracks install dismiss cooldown', () => {
    expect(isInstallDismissedRecently()).toBe(false);
    dismissInstallPrompt();
    expect(isInstallDismissedRecently()).toBe(true);
    clearInstallDismiss();
    expect(isInstallDismissedRecently()).toBe(false);
  });
});
