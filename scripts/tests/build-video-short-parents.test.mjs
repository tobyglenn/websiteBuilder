import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { linkedVideoIds, matchShortsToParents } from '../build_video_short_parents.mjs';

const filler = (seed, count) => Array.from({ length: count }, (_, i) => `${seed}${i}`).join(' ');
const clip = 'the cable retracts slowly after the firmware update so i switched my warm up sets to the original machine downstairs';

test('description links are read from YouTube and site URLs, never the Short itself', () => {
  assert.deepEqual(linkedVideoIds('Full episode: https://youtu.be/csEZTntGi3E'), ['csEZTntGi3E']);
  assert.deepEqual(linkedVideoIds('https://www.youtube.com/watch?v=9JA9pjANcPo&t=3'), ['9JA9pjANcPo']);
  assert.deepEqual(linkedVideoIds('https://tobyonfitnesstech.com/video/h3hq4Owzi74/'), ['h3hq4Owzi74']);
  const videos = [
    { id: 'shortAAAAAA', title: 'Clip', duration_iso: 'PT40S', publishedAt: '2026-01-02T00:00:00Z',
      full_description: 'Watch on my site https://tobyonfitnesstech.com/video/shortAAAAAA/' },
  ];
  assert.deepEqual(matchShortsToParents(videos, () => ''), {});
});

test('matcher prefers explicit links, then transcript overlap with the shortest edit, then strong keyword matches', () => {
  const videos = [
    { id: 'livestream1', title: 'Big livestream', duration_iso: 'PT1H5M', publishedAt: '2026-01-01T00:00:00Z', full_description: 'Livestream.' },
    { id: 'editedcut01', title: 'Firmware review', duration_iso: 'PT12M', publishedAt: '2026-01-03T00:00:00Z', full_description: 'Edited cut.' },
    { id: 'bjjepisode1', title: 'Purple belt coaching', duration_iso: 'PT30M', publishedAt: '2026-01-02T00:00:00Z',
      full_description: 'Coaching white belts, the bow and arrow choke, and collar grips.' },
    { id: 'linkedshort', title: 'A clip', duration_iso: 'PT50S', publishedAt: '2026-01-04T00:00:00Z',
      full_description: 'Watch the full episode: https://youtu.be/bjjepisode1' },
    { id: 'spokenshort', title: 'Slow cables', duration_iso: 'PT40S', publishedAt: '2026-01-05T00:00:00Z', full_description: '' },
    { id: 'keywordshrt', title: 'Bow and arrow choke defense', duration_iso: 'PT40S', publishedAt: '2026-01-06T00:00:00Z',
      full_description: 'Stop the bow and arrow choke by breaking collar grips early.' },
    { id: 'mysteryshrt', title: 'Something else entirely', duration_iso: 'PT40S', publishedAt: '2026-01-06T00:00:00Z', full_description: 'Unrelated words.' },
  ];
  const transcripts = {
    livestream1: `${filler('stream', 400)} ${clip} ${filler('later', 400)}`,
    editedcut01: `${filler('cut', 100)} ${clip} ${filler('end', 50)}`,
    bjjepisode1: `${filler('mat', 300)} bow and arrow choke collar grips white belts`,
    spokenshort: clip,
  };
  const matches = matchShortsToParents(videos, video => transcripts[video.id] || '');
  assert.equal(matches.linkedshort.parent, 'bjjepisode1');
  assert.equal(matches.linkedshort.method, 'description-link');
  assert.equal(matches.spokenshort.parent, 'editedcut01', 'the clip is in both recordings; the focused edit wins');
  assert.equal(matches.spokenshort.method, 'transcript-overlap');
  assert.match(matches.spokenshort.reason, /livestream1/);
  assert.equal(matches.keywordshrt.parent, 'bjjepisode1');
  assert.equal(matches.keywordshrt.method, 'description-keywords');
  assert.equal(matches.mysteryshrt, undefined, 'no confident evidence leaves the Short unmapped');
  assert.equal(matches.livestream1, undefined, 'long-form videos are never mapped');
});

test('manual entries are kept when their parent is a long-form video', () => {
  const videos = [
    { id: 'longvideo01', title: 'Long', duration_iso: 'PT10M', publishedAt: '2026-01-01T00:00:00Z' },
    { id: 'shortvideo1', title: 'Short', duration_iso: 'PT30S', publishedAt: '2026-05-01T00:00:00Z' },
    { id: 'shortvideo2', title: 'Short', duration_iso: 'PT30S', publishedAt: '2026-05-01T00:00:00Z' },
  ];
  const manual = {
    shortvideo1: { parent: 'longvideo01', method: 'manual', reason: 'Toby confirmed.' },
    shortvideo2: { parent: 'shortvideo1', method: 'manual', reason: 'Not a long-form parent.' },
  };
  const matches = matchShortsToParents(videos, () => '', manual);
  assert.deepEqual(matches.shortvideo1, manual.shortvideo1);
  assert.equal(matches.shortvideo2, undefined);
});

test('committed mapping only points Shorts at long-form videos in the catalog', () => {
  const catalog = JSON.parse(readFileSync(resolve('frontend/src/data/videos.json'), 'utf8')).videos;
  const byId = new Map(catalog.map(video => [video.id, video]));
  const { shorts } = JSON.parse(readFileSync(resolve('frontend/src/data/videoShortParents.json'), 'utf8'));
  const methods = new Set(['description-link', 'transcript-overlap', 'description-keywords', 'description-keywords+sibling', 'manual']);
  for (const [id, entry] of Object.entries(shorts)) {
    assert.ok(methods.has(entry.method), `${id} has a known method`);
    assert.ok(entry.reason, `${id} records why it was matched`);
    const parent = byId.get(entry.parent);
    if (!byId.has(id) || !parent) continue; // removed from the catalog since the mapping was built
    assert.equal(byId.get(id).is_short, true, `${id} is a Short`);
    assert.equal(parent.is_short, false, `${id} parent ${entry.parent} is long-form`);
    assert.equal(byId.get(id).parent_id, entry.parent, `videos.json carries ${id}'s parent`);
  }
});
