import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { loadVideoShortRedirects, videoShortRedirects } from '../../src/lib/videoShortRedirects.mjs';

test('mapped Shorts redirect to their parent, localized pages only where they existed', () => {
  const videos = [
    { id: 'long', parent_id: null },
    { id: 'clip', parent_id: 'long' },
    { id: 'clip2', parent_id: 'long' },
    { id: 'chain', parent_id: 'clip' },
    { id: 'lost', parent_id: 'missing' },
  ];
  const pages = { clip: ['de', 'es'], long: ['de'], clip2: [] };
  const redirects = videoShortRedirects(videos, (video, locale) => (pages[video.id] || []).includes(locale));
  assert.deepEqual(redirects, {
    '/video/clip': '/video/long/',
    '/de/video/clip': '/de/video/long/',
    '/es/video/clip': '/video/long/',
    '/video/clip2': '/video/long/',
  });
});

test('every redirect from the committed catalog lands on a generated watch page', () => {
  const catalog = JSON.parse(readFileSync(new URL('../../src/data/videos.json', import.meta.url), 'utf8')).videos;
  const pages = new Set(catalog.filter(video => !video.parent_id).map(video => video.id));
  const redirects = loadVideoShortRedirects();
  const mapped = catalog.filter(video => video.parent_id);
  assert.equal(Object.keys(redirects).filter(path => path.startsWith('/video/')).length, mapped.length);
  for (const [from, to] of Object.entries(redirects)) {
    const id = from.match(/\/video\/([^/]+)$/)?.[1];
    assert.ok(id && !pages.has(id), `${from} has no page of its own`);
    const target = to.match(/^(?:\/(de|es|pt|hi))?\/video\/([^/]+)\/$/);
    assert.ok(target && pages.has(target[2]), `${from} -> ${to} lands on a watch page`);
    assert.equal(catalog.find(video => video.id === id).parent_id, target[2]);
  }
});

test('astro config spreads the Short redirects into its redirect map', () => {
  const config = readFileSync(new URL('../../astro.config.mjs', import.meta.url), 'utf8');
  assert.match(config, /\.\.\.loadVideoShortRedirects\(\)/);
});
