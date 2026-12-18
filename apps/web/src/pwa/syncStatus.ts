export type SyncPhase = 'idle' | 'syncing' | 'error';

export type SyncSnapshot = {
  phase: SyncPhase;
  lastSuccessAt: string | null;
  lastError: string | null;
};

type Listener = (snapshot: SyncSnapshot) => void;

let phase: SyncPhase = 'idle';
let lastSuccessAt: string | null = null;
let lastError: string | null = null;
let inFlight = 0;
const listeners = new Set<Listener>();

function snapshot(): SyncSnapshot {
  return { phase, lastSuccessAt, lastError };
}

function emit() {
  const current = snapshot();
  for (const listener of listeners) listener(current);
}

export function getSyncSnapshot(): SyncSnapshot {
  return snapshot();
}

export function subscribeSyncStatus(listener: Listener): () => void {
  listeners.add(listener);
  listener(snapshot());
  return () => {
    listeners.delete(listener);
  };
}

export function beginSyncRequest(): void {
  inFlight += 1;
  phase = 'syncing';
  emit();
}

export function endSyncRequest(ok: boolean, errorMessage?: string): void {
  inFlight = Math.max(0, inFlight - 1);
  if (ok) {
    lastSuccessAt = new Date().toISOString();
    lastError = null;
    phase = inFlight > 0 ? 'syncing' : 'idle';
  } else {
    lastError = errorMessage ?? 'Request failed';
    phase = inFlight > 0 ? 'syncing' : 'error';
  }
  emit();
}

export function formatSyncLabel(snapshotValue: SyncSnapshot, online: boolean): string {
  if (!online) return 'Offline — server sync paused';
  if (snapshotValue.phase === 'syncing') return 'Syncing…';
  if (snapshotValue.phase === 'error') {
    return snapshotValue.lastError
      ? `Sync error: ${snapshotValue.lastError}`
      : 'Sync error';
  }
  if (snapshotValue.lastSuccessAt) {
    const when = new Date(snapshotValue.lastSuccessAt);
    return `Last synced ${when.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  }
  return 'Waiting for first sync';
}
