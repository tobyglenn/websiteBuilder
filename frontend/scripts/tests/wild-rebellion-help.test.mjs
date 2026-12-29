import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = path => readFileSync(new URL('../../src/' + path, import.meta.url), 'utf8');
const section = name => source('pages/wild-rebellion/' + name + '.astro');
const base = '/wild-rebellion/';
const address = 'toby@tobyonfitness.tech';

test('players can distinguish the combined audio packs from the earlier dialogue packs', () => {
  const guide = section('index');
  assert.match(guide, /84 songs/);
  assert.match(guide, /1\.0\.13 has translated dialogue only/);
  assert.doesNotMatch(guide, /Songs stay in English|17–19 MB/);
  assert.match(section('support'), /Voices and songs ready/);
  assert.match(section('privacy'), /recorded dialogue and, in version 1\.0\.14, translated songs/);
});

test('all four game destinations work as direct, public pages with real topic anchors', () => {
  const shell = source('components/games/WildRebellionHelp.astro');
  assert.ok(shell.includes("const home = '" + base + "'"));
  assert.ok(shell.includes('data-astro-reload'));
  assert.match(shell, /<Layout[^>]+gameHelp/);
  assert.match(shell, /<!--email_off-->[\s\S]*?<slot\s*\/>[\s\S]*?<!--\/email_off-->/);
  const pages = ['index', 'support', 'privacy', 'delete-account'];
  for (const name of pages) {
    const page = section(name);
    assert.match(page, /<Help\s/);
    assert.doesNotMatch(page, /<script|\.ipa\b|\.apk\b|\.aab\b|\/Volumes\/|\/Users\//i);
    if (name !== 'index') {
      assert.ok(shell.includes("home + '" + name + "/'"));
      assert.ok(page.includes('mailto:' + address + '?subject=Wild%20Rebellion'));
    }
    const topics = [...page.matchAll(/\['([\w-]+)',\s*'/g)].map(match => match[1]);
    assert.ok(topics.length > 1);
    assert.deepEqual(topics, [...page.matchAll(/<section id="([\w-]+)">/g)].map(match => match[1]));
    for (const [, path, anchor] of page.matchAll(/href="(\/wild-rebellion\/[\w-]*\/?)?#([\w-]+)"/g)) {
      const target = path ? path.slice(base.length, -1) || 'index' : name;
      assert.ok(section(target).includes('id="' + anchor + '"'), target + '#' + anchor);
    }
  }
});

test('privacy, safety and account deletion are reachable without sign-in or the game', () => {
  const privacy = section('privacy');
  assert.ok(privacy.includes('https://unity.com/legal/privacy-policy'));
  assert.ok(privacy.includes('href="/wild-rebellion/delete-account/"'));
  assert.ok(section('support').includes('do not alert a moderator'));
  const removal = section('delete-account');
  assert.ok(removal.includes('Wild%20Rebellion%20account%20deletion'));
  assert.ok(removal.includes('Settings → Cloud saves → Delete online account'));
  assert.ok(removal.includes('Delete my online account forever'));
  assert.ok(removal.includes('What can remain'));
  assert.ok(removal.includes('Never send a recovery key'));
  for (const file of ['pages/privacy.astro', 'components/games/WildRacingShowcase.astro']) {
    assert.ok(source(file).includes('data-astro-reload href="/wild-rebellion/privacy/"'));
  }
  const layout = source('layouts/Layout.astro');
  for (const integration of ['PostHogAnalytics', 'MicrosoftClarity', 'ClientRouter', 'LangDetect']) {
    assert.ok(layout.includes('!gameHelp && <' + integration), integration);
  }
});
