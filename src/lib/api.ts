const configuredApiBaseUrl = import.meta.env.VITE_RENDER_API_URL as string | undefined;

if (!configuredApiBaseUrl?.trim()) {
  throw new Error(
    'Missing required environment variable VITE_RENDER_API_URL. Set it to the backend API base URL before starting the app.',
  );
}

const API_BASE_URL = configuredApiBaseUrl.trim().replace(/\/$/, '');

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const RENEWABLE_401_MESSAGES = new Set([
  'Missing Atlas session cookie',
  'Invalid or expired Clerk session',
  'Refresh session expired',
  'Invalid refresh session',
]);

type SessionResponse = {
  accessExpiresAt: string | null;
};

type SessionTokenProvider = () => Promise<string | null>;

let accessExpiresAtMs: number | null = null;
let refreshInFlight: Promise<number> | null = null;
let sessionTokenProvider: SessionTokenProvider | null = null;

export function setSessionTokenProvider(provider: SessionTokenProvider | null): void {
  sessionTokenProvider = provider;
}

export function setAccessExpiresAt(value: string | null): void {
  const parsed = value ? Date.parse(value) : NaN;
  accessExpiresAtMs = Number.isFinite(parsed) ? parsed : null;
}

export function clearAccessExpiresAt(): void {
  accessExpiresAtMs = null;
}

export function getAccessExpiresAtMs(): number | null {
  return accessExpiresAtMs;
}

async function sendRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);

  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? ((await response.json()) as unknown) : await response.text();

  if (!response.ok) {
    const message =
      typeof payload === 'object' &&
      payload !== null &&
      'error' in payload &&
      typeof (payload as { error?: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : `Request failed (${response.status})`;

    throw new ApiError(response.status, message);
  }

  return payload as T;
}

async function performRefresh(): Promise<number> {
  if (!sessionTokenProvider) {
    throw new Error('Clerk session token provider is not available');
  }

  const sessionToken = await sessionTokenProvider();
  if (!sessionToken) {
    throw new Error('Clerk session token was not available');
  }

  const response = await sendRequest<SessionResponse>('/api/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ sessionToken }),
  });
  setAccessExpiresAt(response.accessExpiresAt);
  if (accessExpiresAtMs === null) {
    throw new Error('Backend did not return an access token expiry');
  }
  return accessExpiresAtMs;
}

export function refreshBackendSession(): Promise<number> {
  if (!refreshInFlight) {
    refreshInFlight = performRefresh().catch((error: unknown) => {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        clearAccessExpiresAt();
        window.dispatchEvent(new CustomEvent('atlas:session-expired'));
      }
      throw error;
    }).finally(() => {
      refreshInFlight = null;
    });
  }

  return refreshInFlight;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isAuthRequest = path.startsWith('/api/auth/');
  if (
    !isAuthRequest &&
    accessExpiresAtMs !== null &&
    Date.now() >= accessExpiresAtMs - 12_000
  ) {
    await refreshBackendSession();
  }

  try {
    return await sendRequest<T>(path, init);
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 401 &&
      RENEWABLE_401_MESSAGES.has(error.message) &&
      !isAuthRequest
    ) {
      await refreshBackendSession();
      return await sendRequest<T>(path, init);
    }

    throw error;
  }
}
