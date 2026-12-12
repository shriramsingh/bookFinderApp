import NetInfo, { NetInfoState } from '@react-native-community/netinfo';

export interface ConnectivitySnapshot {
  isOnline: boolean;
  isOffline: boolean;
}

let cachedSnapshot: ConnectivitySnapshot | null = null;
let initialized = false;
const listeners = new Set<(snapshot: ConnectivitySnapshot) => void>();

export function evaluateNetInfoState(
  state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>,
): ConnectivitySnapshot {
  // Treat explicit false on either flag as offline; null reachability defaults to online.
  const isOffline =
    state.isConnected === false || state.isInternetReachable === false;
  return {
    isOnline: !isOffline,
    isOffline,
  };
}

function updateCachedSnapshot(next: ConnectivitySnapshot) {
  const changed =
    cachedSnapshot === null ||
    cachedSnapshot.isOffline !== next.isOffline ||
    cachedSnapshot.isOnline !== next.isOnline;
  cachedSnapshot = next;
  if (changed) {
    listeners.forEach(listener => listener(next));
  }
}

function ensureInitialized() {
  if (initialized) {
    return;
  }
  initialized = true;
  NetInfo.addEventListener(state => {
    updateCachedSnapshot(evaluateNetInfoState(state));
  });
}

export function isCachedDeviceOffline(): boolean {
  ensureInitialized();
  return cachedSnapshot?.isOffline ?? false;
}

export async function isDeviceOffline(): Promise<boolean> {
  ensureInitialized();
  try {
    const state = await NetInfo.fetch();
    const snapshot = evaluateNetInfoState(state);
    updateCachedSnapshot(snapshot);
    return snapshot.isOffline;
  } catch {
    return cachedSnapshot?.isOffline ?? false;
  }
}

export function subscribeToConnectivity(
  listener: (snapshot: ConnectivitySnapshot) => void,
): () => void {
  ensureInitialized();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resetNetworkStatusForTests(): void {
  cachedSnapshot = null;
  initialized = false;
  listeners.clear();
}
