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

test('app searches launch in independent documents and transfers keep their guides', async () => {
  const { appLinkAttribute } = await import('./searchDestinations.mjs');
  const { isAppPath } = await import('./projectRoutes.mjs');
  for (const locale of ['en', 'de', 'es', 'pt', 'hi']) {
    for (const [query, expected] of [
      ['BJJ Buddy', '/bjj-buddy/'], ['bjj timer', '/bjj-buddy/#timer'],
      ['speediance login', '/open-gm/'], ['OpenGM', '/open-gm/'],
      ['NutraTrack', '/nutritrack/'], ['neutral track', '/nutritrack/'],
      ['nutrition tracker', '/nutritrack/'], ['gridbound', '/gridbound-realms/'],
    ]) {
      const [page] = searchDestinations(query, locale);
      assert.equal(page.url, expected);
      assert.match(appLinkAttribute(page.url), /data-astro-reload/);
    }
    const prefix = locale === 'en' ? '' : '/' + locale;
    assert.equal(searchDestinations('GitHub', locale)[0].url, prefix + '/projects/?q=github');
    assert.equal(searchDestinations('Lily', locale)[0].url, prefix + '/projects/lilly/');
    assert.equal(searchDestinations('import diary', locale)[0].url, '/projects/nutritrack/#transfer');
    assert.equal(searchDestinations('Pokémon GO', locale)[0].url, '/projects/pokemon-go-automation/');
  }
  assert.equal(isAppPath('/bjj-buddy?timer=true'), true);
  assert.equal(isAppPath('/bjj-buddy/#transfer'), true);
  assert.equal(isAppPath('/bjj-buddy-not'), false);
  assert.equal(isAppPath('/projects/open-gm/'), false);
  assert.equal(isAppPath('https://example.org/open-gm/'), false);
  assert.equal(isAppPath(undefined), false);
});
