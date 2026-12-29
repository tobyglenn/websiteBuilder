import assert from 'node:assert/strict';
import test from 'node:test';
import { hasEpisode, podcastItemIdentity } from '../../src/lib/openclawFeed.ts';
import { readFileSync } from 'node:fs';
const bonus = '<item><title>Agent Stack Shorts: Muse in Chrome</title><guid>agent-stack-shorts-2026-11-14-v2</guid><itunes:episodeType>bonus</itunes:episodeType></item>';
test('unnumbered bonus has stable separate slug and no episode number', () => {
 assert.deepEqual(podcastItemIdentity(bonus), { slug: 'agent-stack-shorts-2026-11-14-v2', number: null, isBonus: true });
});
test('an unnumbered Daily release has its own route without taking an episode number', () => {
 const daily = bonus.replace('agent-stack-shorts-2026-11-14-v2', 'agent-stack-daily-what-opus-5-6-changes');
 assert.deepEqual(podcastItemIdentity(daily), { slug: 'agent-stack-daily-what-opus-5-6-changes', number: null, isBonus: true });
});
test('numbered episodes including zero retain their routes', () => {
 for (const n of [0, 127, 128]) assert.equal(podcastItemIdentity(`<item><itunes:episode>${n}</itunes:episode></item>`).slug, `episode-${n}`);
});
test('bonus title digits cannot steal a numbered route', () => {
 assert.equal(podcastItemIdentity(bonus.replace('Muse in Chrome','Poppy 1.0')).number, null);
});
test('the exo special resolves to its feed URL and never replaces Episode 0', () => {
 const special = '<item><guid>openclaw-special-exo-cluster</guid><itunes:episodeType>bonus</itunes:episodeType></item>';
 const zero = '<item><itunes:episode>0</itunes:episode></item>';
 assert.deepEqual(podcastItemIdentity(special), { slug: 'exo-cluster', number: null, isBonus: true });
 assert.equal(hasEpisode([special, bonus], 0), false);
 assert.equal(hasEpisode([special, zero], 0), true);
 const record = JSON.parse(readFileSync(new URL('../../src/data/podcast-bonus/exo-cluster.json',import.meta.url)));
 assert.match(record.showNotes, /https:\/\/github.com\/exo-explore\/exo/);
 assert.equal(record.cover, '/images/podcast/exo_cluster_cover.png');
});
test('published bonus has rich notes, source links and original transcript', () => {
 const record=JSON.parse(readFileSync(new URL('../../src/data/podcast-bonus/agent-stack-shorts-2026-11-14-v2.json',import.meta.url)));
 assert.match(record.showNotes,/## Muse in Chrome/); assert.match(record.showNotes,/https:\/\/sierra.ai/); assert.ok(record.transcript.length>3000);
});
