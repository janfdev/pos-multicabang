/// <reference types="vite/client" />

/**
 * Configures global API base URL when frontend (Vercel) and backend (Coolify)
 * are deployed on separate origins via VITE_API_URL.
 */
export function installApiBaseUrl() {
  if (typeof window === 'undefined') return;
  const rawBase = (import.meta.env?.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!rawBase) return;

  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === 'string' && (input === '/api' || input.startsWith('/api/'))) {
      return originalFetch(`${rawBase}${input}`, init);
    }
    if (input instanceof Request) {
      const url = new URL(input.url);
      if (url.origin === window.location.origin && (url.pathname === '/api' || url.pathname.startsWith('/api/'))) {
        const rewritten = new Request(`${rawBase}${url.pathname}${url.search}`, input);
        return originalFetch(rewritten, init);
      }
    }
    return originalFetch(input, init);
  };
}
