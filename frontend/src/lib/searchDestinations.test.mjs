import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { searchDestinations } from './searchDestinations.mjs';

test('direct intent finds existing destinations in every supported locale', () => {
  for (const locale of ['en', 'de', 'es', 'pt', 'hi']) {
    for (const query of ['contact', 'about', 'start here']) {
      const [page] = searchDestinations(query, locale);
      assert.ok(page);
      assert.ok(existsSync(new URL(`../pages${page.url.slice(0, -1)}.astro`, import.meta.url)));
    }
  }
});
test('localized intent, casing, short queries and unknown locales', () => {
  assert.equal(searchDestinations('KONTAKT', 'de')[0].url, '/de/contact/');
  assert.equal(searchDestinations('aquí', 'es')[0].url, '/es/start-here/');
  assert.equal(searchDestinations('contact', 'fr')[0].url, '/contact/');
  assert.deepEqual(searchDestinations('a'), []);
  assert.deepEqual(searchDestinations('<script>'), []);
  assert.deepEqual(searchDestinations('zzqnovalidmatch'), []);
});
