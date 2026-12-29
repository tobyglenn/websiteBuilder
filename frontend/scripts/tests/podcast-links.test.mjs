import assert from 'node:assert/strict';
import test from 'node:test';

const base = process.env.SITE_TEST_URL;
async function page(path) {
  const response = await fetch(new URL(path, base), { redirect: 'error' });
  assert.equal(response.status, 200, path);
  return response.text();
}

test('each fitness archive links only to available episode transcripts', { skip: !base }, async () => {
  const available = new Map();
  for (const locale of ['', '/de', '/es', '/hi', '/pt']) {
    const archive = await page(locale + '/podcasts/fitness-tech/');
    const episodes = [...archive.matchAll(/href="(\/podcasts\/toft-[\w-]+\/)"/g)].map(match => match[1]);
    assert.ok(episodes.length, locale + ' archive must include episodes');
    for (const path of episodes) {
      if (!available.has(path)) {
        const episode = await page(path);
        const hasText = /id="transcript"[^>]*>\s*<h2\b[^>]*>[^<]*<\/h2>\s*<pre\b/.test(episode);
        available.set(path, hasText);
      }
      assert.equal(archive.includes('href="' + path + '#transcript"'), available.get(path), locale + path);
    }
  }
  assert.ok([...available.values()].some(Boolean), 'expected at least one published transcript');
});

test('Agent Stack links lead to distinct episodes and available transcripts', { skip: !base }, async () => {
  const archive = await page('/podcasts/agentstack/');
  const paths = [...archive.matchAll(/href="(\/podcasts\/[\w-]+\/)"/g)]
    .map(match => match[1]).filter(path => /\/(episode-\d+|agent-stack-[\w-]+|exo-cluster)\/$/.test(path));
  assert.ok(paths.includes('/podcasts/exo-cluster/'));
  assert.ok(paths.includes('/podcasts/episode-0/'));
  assert.equal(new Set(paths).size, paths.length);
  for (const path of paths) {
    const html = await page(path);
    const advertised = archive.includes('href="' + path + '#transcript"');
    assert.equal(advertised, html.includes('id="transcript"'), path);
    if (advertised) assert.ok(!html.includes('Transcript unavailable.'), path);
  }
});

test('transcript downloads never point to a page or an empty href', { skip: !base }, async () => {
  for (const slug of ['episode-8', 'episode-9', 'episode-81']) {
    const html = await page('/podcasts/' + slug + '/');
    const downloads = [...html.matchAll(/<a href="([^"]*)" download\b/g)];
    if (slug === 'episode-81') assert.ok(downloads.length, 'retain the available download');
    for (const [, href] of downloads) assert.match(href, /\.(?:md|txt)(?:[?#].*)?$/i, slug);
  }
});
