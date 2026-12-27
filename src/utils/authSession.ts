// In-memory session token helper (never persisted in localStorage/sessionStorage).
// Never mutates window.fetch (which is read-only/getter-only in sandboxed iframes).

let inMemoryToken: string | null = null;

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export function getApiBaseUrl(): string {
  return RAW_API_BASE;
}

export function resolveApiUrl(input: RequestInfo | URL): RequestInfo | URL {
  if (!RAW_API_BASE) return input;
  if (typeof input === 'string' && input.startsWith('/api/')) {
    return `${RAW_API_BASE}${input}`;
  }
  return input;
}

export function setSessionToken(token: string | null | undefined): void {
  inMemoryToken = token && token.trim() ? token.trim() : null;
}

export function getSessionToken(): string | null {
  return inMemoryToken;
}

export function clearSessionToken(): void {
  inMemoryToken = null;
}

export function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const target = resolveApiUrl(input);
  const headers = new Headers(
    init?.headers || (input instanceof Request ? input.headers : undefined)
  );
  if (inMemoryToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'NagodJetApp');
  }
  const isCrossOriginApi = Boolean(
    RAW_API_BASE && typeof input === 'string' && input.startsWith('/api/')
  );
  return window.fetch(target, {
    ...init,
    headers,
    credentials: init?.credentials ?? (isCrossOriginApi ? 'include' : 'same-origin'),
  });
}

// Retained as a safe no-op for backward compatibility
export function installAuthFetchInterceptor(): void {
  // Intentionally does not override window.fetch
}
