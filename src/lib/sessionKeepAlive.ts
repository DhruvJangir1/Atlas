import {
  ApiError,
  getAccessExpiresAtMs,
  refreshBackendSession,
} from './api';

const EARLY_REFRESH_MS = 12_000;
const MIN_DELAY_MS = 10_000;
const MAX_DELAY_MS = 50_000;
const BACKOFF_MS = [5_000, 10_000, 20_000, 20_000, 20_000];

let timer: ReturnType<typeof setTimeout> | null = null;
let active = false;
let attempt = 0;

function clearTimer(): void {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
}

function scheduleNext(): void {
  if (!active) return;
  clearTimer();
  const expiry = getAccessExpiresAtMs();
  const untilRefresh = expiry === null ? MIN_DELAY_MS : expiry - EARLY_REFRESH_MS - Date.now();
  const delay = Math.min(MAX_DELAY_MS, Math.max(MIN_DELAY_MS, untilRefresh));
  timer = setTimeout(() => void refreshNow(), delay);
}

function stopAfterAuthFailure(): void {
  stopSessionKeepAlive();
  window.dispatchEvent(new CustomEvent('atlas:session-expired'));
}

async function refreshNow(): Promise<void> {
  if (!active) return;
  clearTimer();
  try {
    await refreshBackendSession();
    attempt = 0;
    scheduleNext();
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      stopAfterAuthFailure();
      return;
    }

    if (attempt >= BACKOFF_MS.length) {
      stopSessionKeepAlive();
      return;
    }

    const delay = BACKOFF_MS[attempt];
    attempt += 1;
    timer = setTimeout(() => void refreshNow(), delay);
  }
}

function refreshIfNearExpiry(): void {
  if (document.visibilityState === 'hidden') return;
  const expiry = getAccessExpiresAtMs();
  if (expiry === null || expiry <= Date.now() + EARLY_REFRESH_MS) {
    void refreshNow();
  } else {
    scheduleNext();
  }
}

export function startSessionKeepAlive(): void {
  if (active) return;
  active = true;
  attempt = 0;
  document.addEventListener('visibilitychange', refreshIfNearExpiry);
  window.addEventListener('focus', refreshIfNearExpiry);
  void refreshNow();
}

export function stopSessionKeepAlive(): void {
  active = false;
  clearTimer();
  document.removeEventListener('visibilitychange', refreshIfNearExpiry);
  window.removeEventListener('focus', refreshIfNearExpiry);
}
