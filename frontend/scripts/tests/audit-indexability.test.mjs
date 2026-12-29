import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const audit = fileURLToPath(new URL('../audit-indexability.mjs', import.meta.url));
const context = 'https://schema.org';
const person = { '@context': context, '@type': 'Person', name: 'Example' };
const website = { '@context': context, '@type': 'WebSite', url: 'https://tobyonfitnesstech.com/' };

function runAudit(schemas, {
  route = '',
  lang = route.match(/^(de|es|hi|pt)\//)?.[1] || 'en',
  head = '',
  body = '',
  linkArchive = true,
  listArchive = true,
} = {}) {
  const cwd = mkdtempSync(join(tmpdir(), 'indexability-test-'));
  try {
    mkdirSync(join(cwd, 'dist', route), { recursive: true });
    writeFileSync(join(cwd, 'dist', route, 'index.html'), `<html lang="${lang}"><head>${head}</head><body>` + schemas.map((schema) => (
      `<script type="application/ld+json">${JSON.stringify(schema)}</script>`
    )).join('\n') + body + '</body></html>');
    // The site-wide discovery checks apply even when the page under test has no videos.
    const dist = join(cwd, 'dist');
    const archiveUrl = new URL('/videos/archive/', website.url).href;
    mkdirSync(join(dist, 'videos', 'archive'), { recursive: true });
    writeFileSync(join(dist, 'videos', 'index.html'), linkArchive ? '<a href="/videos/archive/">Archive</a>' : '');
    writeFileSync(join(dist, 'videos', 'archive', 'index.html'), `
      <html lang="en"><head><link rel="canonical" href="${archiveUrl}">
      <meta name="description" content="All videos"></head><body><h1>Archive</h1></body></html>`);
    writeFileSync(join(dist, 'sitemap-index.xml'), `<urlset>${listArchive ? `<url><loc>${archiveUrl}</loc></url>` : ''}</urlset>`);
    writeFileSync(join(dist, 'robots.txt'), 'Sitemap: https://tobyonfitnesstech.com/sitemap-index.xml\n');
    return spawnSync(process.execPath, [audit], { cwd, encoding: 'utf8' });
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

test('pages using the site layout must not nest a second main landmark', () => {
  const nested = runAudit([], { body: '<main class="site-content"><main>Page</main></main>' });
  assert.equal(nested.status, 1);
  assert.match(nested.stderr, /has 2 main landmarks/);
  const single = runAudit([], { body: '<main class="site-content"><div>Page</div></main>' });
  assert.equal(single.status, 0, single.stderr);
});

test('video archive discovery requires both the videos link and the sitemap entry', () => {
  for (const options of [{ linkArchive: false }, { listArchive: false }]) {
    const result = runAudit([], options);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /video archive must be linked from \/videos\/ and included in the sitemap/);
  }
});

test('localized HTML uses its route language, including valid regional subtags', () => {
  for (const locale of ['de', 'es', 'hi', 'pt']) {
    const route = `${locale}/speediance`;
    assert.equal(runAudit([], { route }).status, 0);
    const invalid = runAudit([], { route, lang: 'en' });
    assert.equal(invalid.status, 1);
    assert.match(invalid.stderr, /declares html lang/);
  }
  assert.equal(runAudit([], { route: 'pt/speediance', lang: 'pt-BR' }).status, 0);
  assert.equal(runAudit([], { route: 'de/affiliate', lang: '', head: '<meta http-equiv="refresh" content="0;url=/de/faq/">' }).status, 0);
});

test('hreflang must resolve to generated content', () => {
  const invalid = runAudit([], { head: '<link rel="alternate" hreflang="de" href="https://tobyonfitnesstech.com/de/missing/">' });
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /hreflang target has no generated HTML/);
});

test('accepts separate context-bearing objects without changing their schema data', () => {
  const result = runAudit([person, website]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /2 JSON-LD scripts/);
});

test('sleep dashboards cannot regress to merchant or unsupported aggregate-rating markup in any language', () => {
  for (const locale of ['', 'de/', 'es/', 'hi/', 'pt/']) {
    const result = runAudit([{
      '@context': context, '@type': 'Product', name: '8Sleep Pod 3',
      aggregateRating: { '@type': 'AggregateRating', ratingValue: '4.7', reviewCount: '2847' },
      offers: { '@type': 'Offer', price: '2495', priceCurrency: 'USD' },
    }], { route: `${locale}sleep` });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /personal sleep-data dashboard/);
    assert.equal(runAudit([person, website], { route: `${locale}sleep` }).status, 0);
  }
});

test('rejects the former top-level array that triggers the Safari TypeError', () => {
  const result = runAudit([[person, website]]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Safari compatibility/);
});

test('rejects empty arrays, absent contexts, and non-string contexts', () => {
  for (const schema of [[], null, 'invalid', {}, { '@context': [] }, { '@context': ' ' }]) {
    const result = runAudit([schema]);
    assert.equal(result.status, 1, JSON.stringify(schema));
    assert.match(result.stderr, /Safari compatibility/);
  }
});

test('allows nested arrays and graph nodes that inherit the root context', () => {
  const result = runAudit([{
    '@context': context,
    '@graph': [{ '@type': 'Person', name: 'Example', sameAs: ['https://example.com/'] }],
  }]);
  assert.equal(result.status, 0, result.stderr);
});

test('still inspects nested Product nodes for existing eligibility failures', () => {
  const result = runAudit([{
    '@context': context,
    '@graph': [{ '@type': 'Product', name: 'Example' }],
  }]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /neither review nor aggregateRating/);
});
