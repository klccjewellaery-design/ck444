// Session token helper using in-memory cache + per-tab sessionStorage fallback
// so browser refreshes or /admin navigation stay authenticated inside iframes.
// Never mutates window.fetch (which is read-only/getter-only in sandboxed iframes).

const SESSION_TOKEN_STORAGE_KEY = 'ck44_session_token';

function readStoredSessionToken(): string | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const val = window.sessionStorage.getItem(SESSION_TOKEN_STORAGE_KEY);
      if (val && val.trim()) return val.trim();
    }
  } catch {
    // Ignore restricted iframe storage errors
  }
  return null;
}

let inMemoryToken: string | null = readStoredSessionToken();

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
  const clean = token && token.trim() ? token.trim() : null;
  inMemoryToken = clean;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (clean) {
        window.sessionStorage.setItem(SESSION_TOKEN_STORAGE_KEY, clean);
      } else {
        window.sessionStorage.removeItem(SESSION_TOKEN_STORAGE_KEY);
      }
    }
  } catch {
    // Ignore restricted iframe storage errors
  }
}

export function getSessionToken(): string | null {
  if (!inMemoryToken) {
    inMemoryToken = readStoredSessionToken();
  }
  return inMemoryToken;
}

export function clearSessionToken(): void {
  inMemoryToken = null;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(SESSION_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore restricted iframe storage errors
  }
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
