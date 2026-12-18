import { RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '../components/ui/Button';

/**
 * Prompt-based SW update UX (vite-plugin-pwa registerType: 'prompt').
 * Never auto-reloads an active session — user must confirm.
 */
export function PwaUpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      // Periodic update checks while the tab stays open (1 hour).
      const hour = 60 * 60 * 1000;
      window.setInterval(() => {
        void registration.update();
      }, hour);
    },
  });

  if (!needRefresh) return null;

  return (
    <div className="pwa-banner pwa-banner-update" role="status" aria-live="polite">
      <div className="pwa-banner-copy">
        <RefreshCw size={18} aria-hidden className="pwa-banner-icon" />
        <div>
          <p className="pwa-banner-title">Update available</p>
          <p className="pwa-banner-desc">
            A new version of StudentOS is ready. Reload when it is convenient — your session will
            stay signed in.
          </p>
        </div>
      </div>
      <div className="pwa-banner-actions">
        <Button
          type="button"
          size="sm"
          variant="primary"
          onClick={() => {
            void updateServiceWorker(true);
          }}
        >
          Reload
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          aria-label="Dismiss update notice"
          onClick={() => setNeedRefresh(false)}
        >
          <X size={16} aria-hidden />
          Later
        </Button>
      </div>
    </div>
  );
}
