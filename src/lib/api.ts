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

type SessionTokenProvider = () => Promise<string | null>;

const RENEWABLE_401_MESSAGES = new Set([
  'Missing Atlas session cookie',
  'Invalid or expired Clerk session',
]);

let sessionTokenProvider: SessionTokenProvider | null = null;
let renewalInFlight: Promise<void> | null = null;

export function setSessionTokenProvider(
  provider: (() => Promise<string | null>) | null,
): void {
  sessionTokenProvider = provider;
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

async function renewSession(): Promise<void> {
  const provider = sessionTokenProvider;
  if (!provider) {
    throw new Error('No session token provider registered');
  }

  const token = await provider();
  if (!token) {
    throw new Error('Clerk session token was not available');
  }

  await sendRequest('/api/auth/session', {
    method: 'POST',
    body: JSON.stringify({ sessionToken: token }),
  });
}

function getRenewal(): Promise<void> {
  if (!renewalInFlight) {
    renewalInFlight = renewSession().finally(() => {
      renewalInFlight = null;
    });
  }

  return renewalInFlight;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    return await sendRequest<T>(path, init);
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 401 &&
      RENEWABLE_401_MESSAGES.has(error.message) &&
      path !== '/api/auth/session' &&
      path !== '/api/auth/logout' &&
      sessionTokenProvider
    ) {
      await getRenewal();
      return await sendRequest<T>(path, init);
    }

    throw error;
  }
}
