import { api, ORIGIN, type Env, type Transport } from './api.ts';
import { Failure } from './errors.ts';

export type Bindings = Env & { STATIC_FILES: { fetch(request: Request): Promise<Response> } };
const root = '/open-gm/';
const paths = new Map([
  ['', 'text/html; charset=utf-8'],
  ['app.js', 'text/javascript; charset=utf-8'],
  ['styles.css', 'text/css; charset=utf-8'],
  ['mark.png', 'image/png'],
  ['jakarta.woff2', 'font/woff2'],
  ['licenses.txt', 'text/plain; charset=utf-8'],
]);
const policy = [
  "default-src 'none'",
  `script-src ${ORIGIN}${root}app.js`, `style-src ${ORIGIN}${root}styles.css`,
  `img-src ${ORIGIN}${root}mark.png`, `font-src ${ORIGIN}${root}jakarta.woff2`,
  `connect-src ${ORIGIN}${root}api/`, "object-src 'none'", "base-uri 'none'",
  "form-action 'none'", "frame-ancestors 'none'", "frame-src 'none'", "worker-src 'none'",
].join('; ');

function headers(type: string) {
  return {
    'Content-Type': type,
    'X-Open-GM-Web': '1',
    'Cache-Control': 'private, no-store, no-transform',
    'CDN-Cache-Control': 'no-store',
    'Content-Security-Policy': policy,
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), display-capture=()',
    'X-Robots-Tag': 'noindex, noarchive',
  };
}

function json(result: unknown, status = 200) {
  return new Response(JSON.stringify(result), {
    status, headers: { ...headers('application/json; charset=utf-8'), ...(status === 429 ? { 'Retry-After': '60' } : {}) },
  });
}

// The transport is injected only by local tests. Production always uses the
// fixed Speediance targets with no environment-controlled proxy or base URL.
export async function serve(request: Request, env: Bindings, transport: Transport): Promise<Response> {
  try {
    const url = new URL(request.url);
    if (url.origin !== ORIGIN || !url.pathname.startsWith(root)) throw new Failure('not_found', 404);
    const path = url.pathname.slice(root.length);
    if (path.startsWith('api/')) {
      const response = await api(request, env, path.slice(4), transport);
      return request.method === 'HEAD'
        ? new Response(null, { status: 204, headers: headers('application/json; charset=utf-8') })
        : json(response);
    }
    const type = paths.get(path);
    if (!type) throw new Failure('not_found', 404);
    if (request.method !== 'GET' && request.method !== 'HEAD') throw new Failure('method', 405);
    const asset = await env.STATIC_FILES.fetch(new Request(ORIGIN + url.pathname));
    if (asset.status !== 200 || asset.redirected) throw new Failure('unavailable', 503);
    return new Response(request.method === 'HEAD' ? null : asset.body, { status: 200, headers: headers(type) });
  } catch (err) {
    if (err instanceof Failure) return json({ error: err.message }, err.status);
    return json({ error: 'unavailable' }, 503);
  }
}

export default {
  fetch(request: Request, env: Bindings) { return serve(request, env, req => fetch(req)); },
};
