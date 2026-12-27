// In-memory session token helper (never persisted in localStorage/sessionStorage).
// Never mutates window.fetch (which is read-only/getter-only in sandboxed iframes).

let inMemoryToken: string | null = null;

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
  const headers = new Headers(
    init?.headers || (input instanceof Request ? input.headers : undefined)
  );
  if (inMemoryToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'NagodJetApp');
  }
  return window.fetch(input, {
    ...init,
    headers,
    credentials: init?.credentials ?? 'same-origin',
  });
}

// Retained as a safe no-op for backward compatibility
export function installAuthFetchInterceptor(): void {
  // Intentionally does not override window.fetch
}
