// Exercise the actual Wrangler bundle inside workerd, not Node’s implementation
// of Request, Response or WebCrypto. No outbound Internet access is permitted.
import { Miniflare, Response as LocalResponse } from 'miniflare';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { fixture, loginBody, today } from './fixtures.mjs';
import { ORIGIN } from '../worker/api.ts';
import { verifyRelease } from '../tools/verify-live.mjs';
import { shift } from '../src/model.ts';

const config = JSON.parse(await readFile('wrangler.jsonc', 'utf8'));
const f = fixture({ atOrigin: true });
let redirectTest = false;
let redirected = false;
const mf = new Miniflare({
  cf: false, enableDevRegistry: false, telemetry: { enabled: false }, logRequests: false,
  workers: [{
    config: {
      name: config.name,
      compatibilityDate: config.compatibility_date,
      manifest: {
        mainModule: 'index.js',
        modulesRoot: process.cwd(),
        modules: { 'index.js': { type: 'esm', contents: await readFile('.worker-build/index.js', 'utf8') } },
      },
      env: {
        OPEN_GM_SESSION_KEY: { type: 'text', value: randomBytes(32).toString('base64') },
        [config.assets.binding]: { type: 'assets' },
        ...Object.fromEntries(config.ratelimits.map(({ name, namespace_id, simple }) =>
          [name, { type: 'rate-limit', namespace: namespace_id, simple }])),
      },
      assets: { directory: config.assets.directory, hasUserWorker: true, runWorkerFirst: config.assets.run_worker_first },
    },
    dev: {
      stripCfConnectingIp: false,
      outboundService: { type: 'fetcher', handler: async req => {
        if (redirectTest) {
          if (new URL(req.url).hostname !== 'api2.speediance.com') {
            redirected = true;
            return new LocalResponse('Unexpected redirect', { status: 500 });
          }
          return new LocalResponse('', { status: 307, headers: { Location: 'https://external.invalid/not-allowed' } });
        }
        const result = await f.transport(req);
        return new LocalResponse(await result.text(), { status: result.status, headers: Object.fromEntries(result.headers) });
      } },
    },
  }],
});

try {
  const page = await mf.dispatchFetch(ORIGIN + '/open-gm/?utm_medium=example', { redirect: 'manual' });
  assert.equal(page.status, 200);
  assert.match(page.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
  assert.equal(await page.text(), await readFile('public/open-gm/index.html', 'utf8'));
  const release = await verifyRelease((url, options) => {
    assert.ok(url.startsWith(ORIGIN + '/open-gm/'));
    assert.ok(!options.body || options.body === '{}');
    assert.ok(!options.headers.Authorization);
    return mf.dispatchFetch(url, { ...options, headers: { ...options.headers, 'CF-Connecting-IP': '192.0.2.92' } });
  });
  assert.equal(release.checks.length, 14);
  assert.equal(f.requests.length, 0);
  const marker = await mf.dispatchFetch(ORIGIN + '/open-gm/api/ready', { method: 'HEAD', redirect: 'manual' });
  assert.equal(marker.status, 204);
  assert.equal(marker.headers.get('X-Open-GM-Web'), '1');
  assert.equal(await marker.text(), '');
  let token = '';
  async function run(route, data, status = 200) {
    const r = await mf.dispatchFetch(ORIGIN + '/open-gm/api/' + route, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Open-GM': '1',
        'CF-Connecting-IP': '192.0.2.51', Origin: ORIGIN, 'Sec-Fetch-Site': 'same-origin',
        ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify(data), redirect: 'manual',
    });
    const body = await r.json();
    assert.equal(r.status, status, `${route} returned ${r.status} ${body.error || ''}`);
    return body;
  }
  assert.ok((await run('ready', {})).ready);
  await run('history', {}, 401);
  token = (await run('login', loginBody)).session;
  assert.ok(token);
  assert.equal((await run('history', { start: shift(today, -89), end: today })).items.length, 9);
  await run('calendar', { month: today.slice(0, 7) });
  await run('workouts', {});
  await run('workout', { code: 'T001' });
  await run('groups', {});
  await run('exercises', { group: '987', page: 1 });
  await run('sets', { day: today, id: '900', kind: 5 });
  await run('catalog', { type: 'courses', page: 1 });
  await run('catalog', { type: 'programs', page: 1 });
  assert.equal((await run('detail', { type: 'programs', id: '801' })).schedule.length, 2);
  assert.equal((await run('detail', { type: 'courses', id: '701' })).movements[2], null);
  await run('detail', { type: 'courses', id: '705' }, 403);
  await run('control', {}, 404);
  redirectTest = true;
  await run('workouts', {}, 502);
  assert.equal(redirected, false);
  assert.ok(f.requests.length > 5 && f.requests.every(r => r.method === 'GET' || r.path.startsWith('/api/app/v2/login/')));
  console.log('Local workerd runtime passed. Static assets, login, account reads and session isolation verified against fixtures.');
} finally { await mf.dispose(); }
