// Public read-only release checks. No user credentials, valid sign-in attempt
// or account lookup is sent. All requests intentionally stay on the apex.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const origin = 'https://tobyonfitnesstech.com';
const base = origin + '/open-gm/';
export async function verifyRelease(transport) {
  const checks = [];
  async function request(path, status, options = {}) {
    const res = await transport(base + path, {
      redirect: 'manual', signal: AbortSignal.timeout(15000), cache: 'no-store',
      ...options, headers: { 'User-Agent': 'TobyOnFitnessTech-OpenGM-Release/1.0', ...options.headers },
    });
    assert.equal(res.status, status, `${path} returned HTTP ${res.status}, expected ${status}`);
    assert.match(res.headers.get('cache-control') ?? '', /no-store/);
    assert.match(res.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/);
    assert.match(res.headers.get('content-security-policy') ?? '', /form-action 'none'/);
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('x-open-gm-web'), '1');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('cross-origin-resource-policy'), 'same-origin');
    assert.equal(res.headers.get('access-control-allow-origin'), null);
    assert.equal(res.headers.get('set-cookie'), null);
    assert.equal(res.headers.get('cross-origin-opener-policy'), 'same-origin');
    assert.equal(res.headers.get('x-robots-tag'), 'noindex, noarchive');
    assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
    checks.push({ method: options.method || 'GET', path, status });
    return res;
  }
  for (const path of ['', '?from=projects', 'app.js', 'styles.css', 'mark.png', 'jakarta.woff2', 'licenses.txt']) {
    const res = await request(path, 200);
    const local = await readFile('public/open-gm/' + (path && !path.startsWith('?') ? path : 'index.html'));
    const data = Buffer.from(await res.arrayBuffer());
    assert.ok(data.equals(local), `Published content differs at ${path || '/open-gm/'}`);
    checks.at(-1).sha256 = createHash('sha256').update(data).digest('hex');
  }
  const api = async (operation, status, source = origin) => {
    const res = await request('api/' + operation, status, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Open-GM': '1', Origin: source }, body: '{}',
    });
    return res.json();
  };
  await request('api/ready', 204, { method: 'HEAD' });
  assert.deepEqual(await api('ready', 200), { ready: true, version: 1 });
  assert.deepEqual(await api('ready', 403, 'https://invalid.example'), { error: 'forbidden' });
  assert.deepEqual(await api('history', 401), { error: 'expired' });
  assert.deepEqual(await api('login', 400), { error: 'bad_request' });
  assert.deepEqual(await api('control', 404), { error: 'not_found' });
  assert.deepEqual(await (await request('api/login', 405)).json(), { error: 'method' });
  return { checkedAt: new Date().toISOString(), base, checks,
    verified: 'Published bytes, isolation headers, gateway readiness, origin rejection and anonymous access. No Speediance credentials or user records were used.' };
}

if (import.meta.main) {
  const report = await verifyRelease(fetch);
  // Cloudflare handles the exact index alias before the Worker. The final
  // document and API responses must still pass all the checks above.
  for (const method of ['GET', 'HEAD']) {
    const path = 'index.html?from=projects';
    const res = await fetch(base + path, {
      method, redirect: 'manual', signal: AbortSignal.timeout(15000), cache: 'no-store',
    });
    assert.equal(res.status, 308);
    assert.equal(res.headers.get('location'), base);
    assert.equal(res.headers.get('set-cookie'), null);
    await res.body?.cancel();
    report.checks.push({ method, path, status: res.status });
  }
  console.log(JSON.stringify(report, null, 2));
}
