import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Download, Share, X } from 'lucide-react';
import { Button } from '../components/ui/Button';
import {
  clearInstallDismiss,
  dismissInstallPrompt,
  getInstallPlatform,
  isStandaloneDisplay,
  type BeforeInstallPromptEventLike,
} from './installState';

export const OPEN_INSTALL_EVENT = 'studentos:open-install';

const PREVIEW_INSTALL_URL = 'http://localhost:4173/';
const HANDOFF_FLAG = 'studentos.pwa.justInstalled';

/** Open the install UI from nav or other controls. */
export function openInstallPrompt(): void {
  clearInstallDismiss();
  window.dispatchEvent(new Event(OPEN_INSTALL_EVENT));
}

function tryCloseBrowserTab() {
  try {
    window.close();
  } catch {
    /* browsers block close on user-opened tabs */
  }
  try {
    // Some Chromium builds allow close after opener-less history replace.
    window.open('', '_self');
    window.close();
  } catch {
    /* ignore */
  }
}

function handoffAfterInstall() {
  try {
    sessionStorage.setItem(HANDOFF_FLAG, '1');
  } catch {
    /* ignore */
  }
  // Browser usually launches the standalone window. Closing this tab is best-effort.
  tryCloseBrowserTab();
  window.setTimeout(tryCloseBrowserTab, 120);
  window.setTimeout(tryCloseBrowserTab, 450);
  window.setTimeout(tryCloseBrowserTab, 1200);
}

/**
 * One-click install when Chrome fires beforeinstallprompt.
 * After accept, hand off to the installed app and try to close this browser tab.
 */
export function PwaInstallPrompt() {
  const titleId = useId();
  const deferredRef = useRef<BeforeInstallPromptEventLike | null>(null);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEventLike | null>(null);
  const [standalone, setStandalone] = useState(() => isStandaloneDisplay());
  const [cardOpen, setCardOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [waitFailed, setWaitFailed] = useState(false);
  const [installed, setInstalled] = useState(() => {
    try {
      return sessionStorage.getItem(HANDOFF_FLAG) === '1';
    } catch {
      return false;
    }
  });
  const platform = useMemo(() => getInstallPlatform(), []);
  const isDevVite =
    typeof window !== 'undefined' &&
    (window.location.port === '5173' || import.meta.env.DEV);

  useEffect(() => {
    const syncStandalone = () => setStandalone(isStandaloneDisplay());
    syncStandalone();
    const mq = window.matchMedia('(display-mode: standalone)');
    mq.addEventListener?.('change', syncStandalone);
    const onInstalled = () => {
      syncStandalone();
      deferredRef.current = null;
      setDeferred(null);
      setInstalled(true);
      setCardOpen(true);
      handoffAfterInstall();
    };
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      mq.removeEventListener?.('change', syncStandalone);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    const onBip = (event: Event) => {
      event.preventDefault();
      const bip = event as BeforeInstallPromptEventLike;
      deferredRef.current = bip;
      setDeferred(bip);
      setWaitFailed(false);
      setWaiting(false);
    };
    window.addEventListener('beforeinstallprompt', onBip);
    return () => window.removeEventListener('beforeinstallprompt', onBip);
  }, []);

  const runNativeInstall = useCallback(async () => {
    const event = deferredRef.current;
    if (!event || busy) return false;
    setBusy(true);
    try {
      await event.prompt();
      const choice = await event.userChoice;
      deferredRef.current = null;
      setDeferred(null);
      if (choice.outcome === 'accepted') {
        setInstalled(true);
        setCardOpen(true);
        handoffAfterInstall();
        return true;
      }
      dismissInstallPrompt();
      setCardOpen(false);
      return false;
    } catch {
      deferredRef.current = null;
      setDeferred(null);
      return false;
    } finally {
      setBusy(false);
    }
  }, [busy]);

  const openCardOrInstall = useCallback(async () => {
    clearInstallDismiss();
    setWaitFailed(false);
    setInstalled(false);

    if (deferredRef.current) {
      setCardOpen(true);
      await runNativeInstall();
      return;
    }

    if (platform === 'ios') {
      setCardOpen(true);
      return;
    }

    setCardOpen(true);
    setWaiting(true);
    const started = Date.now();
    while (Date.now() - started < 8000) {
      if (deferredRef.current) {
        setWaiting(false);
        await runNativeInstall();
        return;
      }
      await new Promise((r) => window.setTimeout(r, 250));
    }
    setWaiting(false);
    setWaitFailed(true);
  }, [platform, runNativeInstall]);

  useEffect(() => {
    const onOpen = () => {
      void openCardOrInstall();
    };
    window.addEventListener(OPEN_INSTALL_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_INSTALL_EVENT, onOpen);
  }, [openCardOrInstall]);

  const onDismiss = useCallback(() => {
    dismissInstallPrompt();
    setCardOpen(false);
    setWaiting(false);
    setWaitFailed(false);
    setInstalled(false);
    try {
      sessionStorage.removeItem(HANDOFF_FLAG);
    } catch {
      /* ignore */
    }
  }, []);

  const closeTabNow = useCallback(() => {
    handoffAfterInstall();
    tryCloseBrowserTab();
    // If the browser blocks close, keep the handoff screen visible.
  }, []);

  if (standalone) return null;

  if (installed) {
    return (
      <div className="pwa-handoff" role="status" aria-live="polite" aria-labelledby={titleId}>
        <div className="pwa-handoff-card">
          <div className="pwa-handoff-icon" aria-hidden>
            <CheckCircle2 size={36} />
          </div>
          <p id={titleId} className="pwa-handoff-title">
            StudentOS is installed
          </p>
          <p className="pwa-handoff-desc">
            Your app window should be open now. Closing this browser tab…
          </p>
          <div className="pwa-handoff-actions">
            <Button type="button" variant="primary" onClick={closeTabNow}>
              Close this tab &amp; use the app
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onDismiss}>
              Stay in browser
            </Button>
          </div>
          <p className="pwa-handoff-hint">
            If the tab stays open, use your taskbar / Start menu StudentOS icon — that is the
            installed app.
          </p>
        </div>
      </div>
    );
  }

  // No floating bottom-right chip — install lives in the navbar / sidebar only.
  if (!cardOpen) return null;

  return (
    <div
      className="pwa-install-card"
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
    >
      <div className="pwa-install-card-head">
        <div className="pwa-install-card-brand" aria-hidden>
          <img src="/icons/icon-96.png" width={40} height={40} alt="" />
        </div>
        <div className="pwa-install-card-text">
          <p id={titleId} className="pwa-install-title">
            Install StudentOS
          </p>
          <p className="pwa-install-desc">
            {platform === 'ios'
              ? 'iPhone and iPad install from Safari: Share → Add to Home Screen.'
              : deferred
                ? 'One click installs StudentOS like an app on this device.'
                : waiting
                  ? 'Preparing the browser install prompt…'
                  : 'Chrome needs an active service worker before one-click install is available.'}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="pwa-install-close"
          aria-label="Dismiss install prompt"
          onClick={onDismiss}
        >
          <X size={18} aria-hidden />
        </Button>
      </div>

      <div className="pwa-install-actions">
        {platform === 'ios' ? (
          <p className="pwa-install-hint">
            <Share size={16} aria-hidden />
            Use Safari’s Share sheet. Chrome on iOS cannot install PWAs.
          </p>
        ) : deferred ? (
          <Button type="button" variant="primary" disabled={busy} onClick={() => void runNativeInstall()}>
            <Download size={16} aria-hidden />
            {busy ? 'Opening…' : 'Install'}
          </Button>
        ) : waiting ? (
          <Button type="button" variant="primary" disabled>
            Preparing install…
          </Button>
        ) : waitFailed ? (
          <>
            {isDevVite ? (
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  window.location.assign(PREVIEW_INSTALL_URL);
                }}
              >
                <Download size={16} aria-hidden />
                Open installable preview
              </Button>
            ) : null}
            <Button type="button" variant="secondary" onClick={() => void openCardOrInstall()}>
              Try again
            </Button>
          </>
        ) : (
          <Button type="button" variant="primary" onClick={() => void openCardOrInstall()}>
            <Download size={16} aria-hidden />
            Install
          </Button>
        )}
        <Button type="button" variant="ghost" size="sm" onClick={onDismiss}>
          Not now
        </Button>
      </div>
    </div>
  );
}
