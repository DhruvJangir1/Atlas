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

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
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
