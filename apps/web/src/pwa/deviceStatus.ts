export type NetworkState = 'online' | 'offline';

export type BatteryState = {
  supported: boolean;
  level: number | null;
  charging: boolean | null;
};

type BatteryLike = {
  level: number;
  charging: boolean;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
};

type NavigatorWithBattery = Navigator & {
  getBattery?: () => Promise<BatteryLike>;
};

export function readNetworkState(): NetworkState {
  if (typeof navigator === 'undefined') return 'online';
  return navigator.onLine ? 'online' : 'offline';
}

export function emptyBatteryState(): BatteryState {
  return { supported: false, level: null, charging: null };
}

export function formatBatteryLabel(battery: BatteryState): string | null {
  if (!battery.supported || battery.level === null) return null;
  const pct = Math.round(battery.level * 100);
  if (battery.charging) return `${pct}% charging`;
  return `${pct}%`;
}

/** Subscribe to Battery Status API when the browser exposes it. Never invents values. */
export async function subscribeBattery(
  onChange: (state: BatteryState) => void,
): Promise<() => void> {
  const nav = typeof navigator === 'undefined' ? null : (navigator as NavigatorWithBattery);
  if (!nav?.getBattery) {
    onChange(emptyBatteryState());
    return () => undefined;
  }
  try {
    const battery = await nav.getBattery();
    const emit = () => {
      onChange({
        supported: true,
        level: Number.isFinite(battery.level) ? battery.level : null,
        charging: Boolean(battery.charging),
      });
    };
    emit();
    battery.addEventListener('levelchange', emit);
    battery.addEventListener('chargingchange', emit);
    return () => {
      battery.removeEventListener('levelchange', emit);
      battery.removeEventListener('chargingchange', emit);
    };
  } catch {
    onChange(emptyBatteryState());
    return () => undefined;
  }
}
