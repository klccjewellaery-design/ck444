/**
 * Cloudflare Worker entry point for NagodJet (ck444)
 * - Routes all /api/* requests to the edge API router (./functions/api/[[path]].ts)
 * - Serves built Vite frontend assets from ./dist via env.ASSETS with SPA fallback
 */
import { onRequest } from './functions/api/[[path]]';

interface AssetFetcher {
  fetch(input: Request | URL | string): Promise<Response>;
}

interface WorkerEnv {
  ASSETS?: AssetFetcher;
  NAGODJET_KV?: {
    get(key: string, type?: 'text' | 'json'): Promise<unknown>;
    put(key: string, value: string): Promise<void>;
  };
  SESSION_SECRET?: string;
  GAMECLOUD_LAUNCH_URL?: string;
  GAMECLOUD_RESELLER_ID?: string;
  GAMECLOUD_PREFIX?: string;
  GAMECLOUD_API_TOKEN?: string;
  GAMECLOUD_SECRET_KEY?: string;
  GAMECLOUD_CURRENCY_CODE?: string;
  GAMECLOUD_WEBHOOK_SECRET?: string;
  ALLOWED_CORS_ORIGINS?: string;
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    // Handle all API routes directly inside the Worker (never returns HTTP 405)
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      return onRequest({
        request,
        env,
        params: { path: url.pathname.replace(/^\/api\/?/, '') },
      });
    }

    // Serve static frontend files from ./dist via Cloudflare Static Assets binding
    if (env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);

      // Force fresh HTML / service worker after every new Cloudflare deploy
      const contentType = assetRes.headers.get('content-type') || '';
      if (
        url.pathname === '/' ||
        url.pathname === '/index.html' ||
        url.pathname === '/sw.js' ||
        contentType.includes('text/html')
      ) {
        const freshHeaders = new Headers(assetRes.headers);
        freshHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        return new Response(assetRes.body, {
          status: assetRes.status,
          statusText: assetRes.statusText,
          headers: freshHeaders,
        });
      }

      // SPA fallback for client routes such as /admin
      if (
        assetRes.status === 404 &&
        request.method.toUpperCase() === 'GET' &&
        !url.pathname.includes('.')
      ) {
        const indexRes = await env.ASSETS.fetch(new URL('/index.html', url.origin));
        const spaHeaders = new Headers(indexRes.headers);
        spaHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        return new Response(indexRes.body, {
          status: 200,
          headers: spaHeaders,
        });
      }

      return assetRes;
    }

    return new Response('NagodJet assets binding not configured', { status: 500 });
  },
};
