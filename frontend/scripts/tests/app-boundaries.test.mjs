import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { isAppPath, projectGuide, projectLaunch, standaloneApps } from '../../src/lib/projectRoutes.mjs';
import { appLinkAttribute } from '../../src/lib/searchDestinations.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const origin = 'https://tobyonfitnesstech.com';
const apps = ['bjj-buddy', 'nutritrack', 'open-gm', 'gridbound-realms', 'mma-rpg'];
const read = file => readFileSync(file, 'utf8');
const folder = slug => join(root, 'public', slug);
const launch = slug => new URL(projectLaunch(slug), origin);
const attr = (tag, name) => tag.match(new RegExp('\\s' + name + '\\s*=\\s*(["\\x27])(.*?)\\1', 'is'))?.[2];

function asset(slug, ref, base = launch(slug)) {
  const url = new URL(ref, base);
  assert.equal(url.origin, origin, ref);
  assert.ok(url.pathname.startsWith('/' + slug + '/'), ref);
  const file = realpathSync(join(root, 'public', decodeURIComponent(url.pathname)));
  assert.ok(file.startsWith(realpathSync(folder(slug)) + sep), ref);
  assert.ok(statSync(file).isFile() && statSync(file).size > 0, ref);
  return file;
}

test('direct launches leave Astro, while project guides stay on the site', () => {
  for (const slug of apps) {
    assert.ok(standaloneApps.includes(slug));
    assert.equal(projectLaunch(slug), '/' + slug + '/');
    for (const path of ['/' + slug, projectLaunch(slug), projectLaunch(slug) + '?from=site#start']) {
      assert.ok(isAppPath(path), path);
      assert.match(appLinkAttribute(path), /\bdata-astro-reload\b/, path);
    }
    for (const path of [projectGuide(slug), '/' + slug + '-guide/', 'https://example.org/' + slug + '/']) {
      assert.equal(isAppPath(path), false, path);
      assert.equal(appLinkAttribute(path), '', path);
    }
  }
  // Literal anchors bypass the helper used for dynamic search results.
  for (const file of readdirSync(join(root, 'src'), { recursive: true }).filter(f => f.endsWith('.astro'))) {
    for (const [tag] of read(join(root, 'src', file)).matchAll(/<a\s[^>]*>/gi)) {
      const href = attr(tag, 'href');
      if (!href || !/^(?:\/|https?:)/.test(href)) continue;
      const url = new URL(href, origin);
      if (url.origin !== origin || !isAppPath(url.pathname)) continue;
      assert.ok(!apps.includes(url.pathname.slice(1)), file + ' must retain the trailing slash');
      if (attr(tag, 'target') !== '_blank') assert.match(tag, /\bdata-astro-reload\b/, file);
    }
  }
});

const scripts = new Map();
for (const slug of apps) {
  const files = readdirSync(folder(slug), { recursive: true });
  const js = files.filter(f => f.endsWith('.js')).map(f => read(join(folder(slug), f))).join('\n');
  scripts.set(slug, js);

  test(slug + ' loads an independent shell and its own executable assets', () => {
    const html = read(join(folder(slug), 'index.html'));
    const meta = html.match(/<meta\b[^>]*http-equiv=["']Content-Security-Policy["'][^>]*>/i)?.[0];
    assert.ok(meta && html.indexOf(meta) < html.indexOf('<script'), 'CSP must precede scripts');
    const policy = new Map(attr(meta, 'content').split(';').map(rule => {
      const [name, ...sources] = rule.trim().split(/\s+/);
      return [name, sources];
    }));
    for (const directive of ['default-src', 'object-src', 'base-uri']) {
      assert.deepEqual(policy.get(directive), ["'none'"], directive);
    }
    // The Firebase Auth SDK has its own Google API loader. No remote script
    // is loaded by the shell, and no tag manager is permitted by policy.
    const allowed = new Set(["'self'"]);
    if (slug === 'bjj-buddy') allowed.add('https://apis.google.com');
    for (const directive of ['script-src', 'script-src-elem']) {
      const sources = policy.get(directive) ?? policy.get('script-src');
      assert.ok(sources?.includes("'self'") && sources.every(src => allowed.has(src)), directive);
    }
    if (slug === 'open-gm') {
      assert.deepEqual(policy.get('connect-src'), ["'self'"]);
      assert.deepEqual(policy.get('worker-src'), ["'none'"]);
    }
    if (slug !== 'nutritrack') assert.ok(!/serviceWorker\s*\.\s*register\s*\(/.test(js), 'unexpected worker');
    assert.doesNotMatch(html, /astro-view-transitions-enabled|<base\b|posthog|google-analytics|googletagmanager|data-analytics-event/i);
    assert.ok(!/\b(?:posthog|gtag\s*\(|getAnalytics\s*\(|navigator\.sendBeacon\s*\()|google-analytics\.com/i.test(js), 'unexpected tracking code');
    assert.match(html, /<script\b/i);
    for (const [tag] of html.matchAll(/<(?:script|img|link|source)\b[^>]*>/gi)) {
      const ref = attr(tag, 'src') ?? attr(tag, 'href');
      assert.ok(ref, tag);
      if (attr(tag, 'rel') === 'canonical') {
        assert.equal(ref, launch(slug).href);
        continue;
      }
      if (ref.startsWith('data:image/') && attr(tag, 'rel') === 'icon') continue;
      const file = asset(slug, ref);
      const integrity = attr(tag, 'integrity');
      if (slug === 'open-gm' && /\.(?:js|css)$/.test(file)) assert.ok(integrity, ref);
      if (integrity) {
        const [algorithm, digest] = integrity.split('-');
        assert.match(algorithm, /^sha(?:256|384|512)$/);
        assert.equal(createHash(algorithm).update(readFileSync(file)).digest('base64'), digest, ref);
      }
    }
    for (const file of files.filter(f => /\.(?:js|css)$/.test(f))) {
      const pattern = file.endsWith('.js')
        ? /\b(?:import\s*\(?|from)\s*["']((?:\.\.?\/|\/|https?:\/\/)[^"'\s]+)["']/g
        : /url\(\s*["']?([^'")\s]+)/g;
      for (const [, ref] of read(join(folder(slug), file)).matchAll(pattern)) {
        if (!/^(?:data:|#)/.test(ref)) asset(slug, ref, new URL(file, launch(slug)));
      }
    }
  });
}

test('saved journals and games keep distinct keys and never clear the entire origin', () => {
  const keys = {
    'bjj-buddy': ['bjj-buddy-storage', 'bjj:firebase:'],
    nutritrack: ['toft.nutritrack.v2', 'nutritrack-storage'],
    'gridbound-realms': ['gridbound_save'],
    'mma-rpg': ['mma-rpg-save', 'mma_rpg_save'],
  };
  for (const [slug, js] of scripts) {
    const globalClear = /\b(?:localStorage|sessionStorage|Storage\.prototype)\s*(?:\??\.\s*clear|\[\s*["']clear["']\s*\])\s*\(/;
    assert.ok(!globalClear.test(js), slug + ' must only remove its own keys');
    for (const [owner, names] of Object.entries(keys)) {
      for (const name of names) assert.equal(js.includes(name), owner === slug, slug + ' / ' + name);
    }
  }
  assert.match(scripts.get('nutritrack'), /indexedDB\.open\s*\(/);
  assert.doesNotMatch(scripts.get('open-gm'), /\b(?:localStorage|sessionStorage|indexedDB|document\.cookie|caches\.open)\b/);
});

const diary = launch('nutritrack');
const offline = read(asset('nutritrack', './offline.js'));

test('the installed diary and its worker stay below /nutritrack/', () => {
  const manifest = JSON.parse(read(asset('nutritrack', './manifest.webmanifest')));
  for (const key of ['id', 'start_url', 'scope']) assert.equal(new URL(manifest[key], diary).href, diary.href);
  for (const icon of manifest.icons) asset('nutritrack', icon.src);
  for (const pathname of ['/nutritrack/', '/', '/nutritrack-copy/', '/open-gm/']) {
    const calls = [];
    runInNewContext(offline, {
      location: new URL(pathname, origin),
      window: { addEventListener(type, listener) { if (type === 'load') listener(); } },
      navigator: { serviceWorker: { async register(url, options) { calls.push({ url, options }); } } },
    });
    assert.equal(calls.length, pathname === diary.pathname ? 1 : 0, pathname);
    for (const { url, options } of calls) {
      assert.equal(new URL(url, diary).href, new URL('./service-worker.js', diary).href);
      assert.equal(new URL(options.scope, diary).href, diary.href);
    }
  }
});

test('offline install, cleanup and fetch affect only the public NutriTrack shell', async () => {
  const events = {};
  const shell = new Set();
  const stale = 'toft.nutritrack.shell.old';
  const deleted = [];
  const cache = {
    addAll(requests) {
      for (const request of requests) {
        const url = new URL(request.url);
        asset('nutritrack', request.url);
        assert.equal(url.search, '');
        assert.equal(request.credentials, 'omit');
        shell.add(url.pathname);
      }
    },
    match(path) { return shell.has(path) ? path : undefined; },
  };
  let current;
  runInNewContext(read(asset('nutritrack', './service-worker.js')), {
    URL,
    Request: class extends Request { constructor(url, options) { super(new URL(url, diary), options); } },
    self: { location: diary, clients: { claim() {} }, addEventListener(type, fn) { events[type] = fn; } },
    caches: {
      async open(key) { current = key; return cache; },
      async keys() { return [current, stale, 'toft.nutritrack.backups', 'toft.bjj.shell.old', 'other']; },
      async delete(key) { deleted.push(key); },
    },
    fetch() { assert.fail('offline tests must not need the network'); },
  });
  async function lifecycle(type) {
    let task;
    events[type]({ waitUntil(promise) { task = promise; } });
    assert.ok(task);
    await task;
  }
  await lifecycle('install');
  assert.match(current, /^toft\.nutritrack\.shell\./);
  for (const [tag] of read(join(folder('nutritrack'), 'index.html')).matchAll(/<script\b[^>]*>/gi)) {
    assert.ok(shell.has(new URL(attr(tag, 'src'), diary).pathname), tag);
  }
  await lifecycle('activate');
  assert.deepEqual(deleted, [stale]);
  function response(path, options) {
    let result;
    events.fetch({ request: new Request(new URL(path, diary), options), respondWith(value) { result = value; } });
    return result;
  }
  assert.equal(await response('./'), '/nutritrack/index.html');
  for (const path of shell) assert.equal(await response(path), path);
  for (const path of ['/', '/bjj-buddy/', '/open-gm/api/login', './api/search?q=food', './backup.json', 'https://example.org/nutritrack/index.html']) {
    assert.equal(response(path), undefined, path);
  }
  assert.equal(response('./', { method: 'POST' }), undefined);
  assert.equal(response('./', { headers: { Range: 'bytes=0-1' } }), undefined);
});
