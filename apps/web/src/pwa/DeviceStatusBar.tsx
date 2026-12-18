import { useEffect, useState } from 'react';
import { Battery, BatteryCharging, Wifi, WifiOff } from 'lucide-react';
import {
  emptyBatteryState,
  formatBatteryLabel,
  readNetworkState,
  subscribeBattery,
  type BatteryState,
  type NetworkState,
} from './deviceStatus';
import { formatSyncLabel, getSyncSnapshot, subscribeSyncStatus, type SyncSnapshot } from './syncStatus';

/**
 * Compact connection / sync / battery strip for the authenticated shell.
 * Battery appears only when the Battery Status API is available.
 */
export function DeviceStatusBar() {
  const [network, setNetwork] = useState<NetworkState>(() => readNetworkState());
  const [battery, setBattery] = useState<BatteryState>(() => emptyBatteryState());
  const [sync, setSync] = useState<SyncSnapshot>(() => getSyncSnapshot());

  useEffect(() => {
    const onOnline = () => setNetwork('online');
    const onOffline = () => setNetwork('offline');
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    setNetwork(readNetworkState());
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => subscribeSyncStatus(setSync), []);

  useEffect(() => {
    let cancel: () => void = () => undefined;
    void subscribeBattery(setBattery).then((unsubscribe) => {
      cancel = unsubscribe;
    });
    return () => {
      cancel();
    };
  }, []);

  const online = network === 'online';
  const batteryLabel = formatBatteryLabel(battery);
  const syncLabel = formatSyncLabel(sync, online);

  return (
    <div
      className={online ? 'device-status' : 'device-status is-offline'}
      role="status"
      aria-live="polite"
    >
      <span className="device-status-item">
        {online ? <Wifi size={14} aria-hidden /> : <WifiOff size={14} aria-hidden />}
        {online ? 'Online' : 'Offline'}
      </span>
      <span className="device-status-item device-status-sync">{syncLabel}</span>
      {batteryLabel ? (
        <span className="device-status-item">
          {battery.charging ? (
            <BatteryCharging size={14} aria-hidden />
          ) : (
            <Battery size={14} aria-hidden />
          )}
          {batteryLabel}
        </span>
      ) : null}
    </div>
  );
}
