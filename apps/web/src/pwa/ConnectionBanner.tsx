import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { readNetworkState, type NetworkState } from './deviceStatus';

/** Global offline banner for marketing + app shells. */
export function ConnectionBanner() {
  const [network, setNetwork] = useState<NetworkState>(() => readNetworkState());
  const [recovered, setRecovered] = useState(false);

  useEffect(() => {
    const onOnline = () => {
      setNetwork('online');
      setRecovered(true);
      window.setTimeout(() => setRecovered(false), 3500);
    };
    const onOffline = () => {
      setNetwork('offline');
      setRecovered(false);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    setNetwork(readNetworkState());
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (network === 'offline') {
    return (
      <div className="connection-banner is-offline" role="alert">
        <WifiOff size={16} aria-hidden />
        <div>
          <p className="connection-banner-title">You are offline</p>
          <p className="connection-banner-desc">
            Cached pages may still open. Account data and saves need a network connection.
          </p>
        </div>
      </div>
    );
  }

  if (recovered) {
    return (
      <div className="connection-banner is-online" role="status" aria-live="polite">
        <div>
          <p className="connection-banner-title">Back online</p>
          <p className="connection-banner-desc">Connection restored. Retry any action that failed.</p>
        </div>
      </div>
    );
  }

  return null;
}
