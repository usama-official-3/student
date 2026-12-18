import { describe, expect, it } from 'vitest';
import { emptyBatteryState, formatBatteryLabel, readNetworkState } from './deviceStatus';
import { formatSyncLabel } from './syncStatus';

describe('device status helpers', () => {
  it('formats battery only when supported values exist', () => {
    expect(formatBatteryLabel(emptyBatteryState())).toBeNull();
    expect(
      formatBatteryLabel({ supported: true, level: 0.42, charging: false }),
    ).toBe('42%');
    expect(
      formatBatteryLabel({ supported: true, level: 0.8, charging: true }),
    ).toBe('80% charging');
  });

  it('reads network state without inventing offline', () => {
    expect(['online', 'offline']).toContain(readNetworkState());
  });

  it('keeps sync labels honest', () => {
    expect(
      formatSyncLabel({ phase: 'idle', lastSuccessAt: null, lastError: null }, false),
    ).toBe('Offline — server sync paused');
    expect(
      formatSyncLabel({ phase: 'syncing', lastSuccessAt: null, lastError: null }, true),
    ).toBe('Syncing…');
    expect(
      formatSyncLabel(
        { phase: 'idle', lastSuccessAt: '2026-12-09T06:00:00.000Z', lastError: null },
        true,
      ),
    ).toMatch(/^Last synced /);
  });
});
