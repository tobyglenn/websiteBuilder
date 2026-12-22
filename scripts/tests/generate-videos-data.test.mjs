import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

test('catalog preserves fresh inventory and metadata, quotes sources, and verifies transcripts', t => {
  const root = mkdtempSync(join(tmpdir(), 'video-catalog-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (name, data) => {
    mkdirSync(join(root, name, '..'), { recursive: true });
    writeFileSync(join(root, name), typeof data === 'string' ? data : JSON.stringify(data));
  };
  const video = { id: 'old', title: 'Training with the family', description: '', publishedAt: '2026-09-21T12:00:00Z' };
  write('scripts/channel_videos_base.json', { fetchedAt: '2026-09-21', channelStats: { subscriberCount: 370 }, videos: [video] });
  const stats = { subscriberCount: 374, videoCount: 2 };
  write('frontend/src/data/videos.json', { fetchedAt: '2026-09-28', channelStats: stats, videos: [video, { ...video, id: 'new', title: 'Newest video', description: '- This is a quoted point from the actual description.' }] });
  write('frontend/src/data/excludedVideos.json', ['removed']);
  write('frontend/src/data/videoEditorialOverrides.json', {new:{title:'Corrected title', category:'wearables', tags:['wearables']}});
  write('yt_videos_full.json', [{ id: 'old', title: 'Stale title', date: '2025-01-01' }, {id:'removed',title:'Do not restore this video'}]);
  write('transcript_index.json', [{ video_id: 'old', file: 'missing.txt', word_count: 30 }, { video_id: 'new', file: 'new.txt', word_count: 6 }]);
  write('frontend/src/data/transcripts/new.txt', 'A real transcript about the latest video.');
  const run = () => execFileSync(process.execPath, [resolve('scripts/generate_videos_data.mjs')], { env: { ...process.env, VIDEO_CATALOG_ROOT: root } });
  run();
  const first = readFileSync(join(root, 'frontend/src/data/videos.json'), 'utf8');
  const output = JSON.parse(first);
  assert.equal(output.videos.length, 2);
  assert.deepEqual(output.channelStats, stats);
  assert.equal(output.fetchedAt, '2026-09-28');
  const old = output.videos.find(v => v.id === 'old');
  assert.equal(old.title, video.title);
  assert.equal(old.publishedAt, video.publishedAt);
  assert.equal(old.has_transcript, false);
  assert.deepEqual(old.key_takeaways, []);
  assert.ok(!old.tags.includes('coding'), 'training must not match the substring ai');
  assert.deepEqual(output.videos.find(v => v.id === 'new').key_takeaways, ['This is a quoted point from the actual description.']);
  assert.equal(output.videos.find(v => v.id === 'new').title, 'Corrected title');
  assert.equal(output.videos.find(v => v.id === 'new').category, 'wearables');
  assert.deepEqual(output.videos.find(v => v.id === 'new').tags, ['wearables']);
  assert.equal(output.videosWithTranscripts, 1);
  run();
  assert.equal(readFileSync(join(root, 'frontend/src/data/videos.json'), 'utf8'), first);
});

test('catalog links Shorts to their long-form parent and copies page summaries', t => {
  const root = mkdtempSync(join(tmpdir(), 'video-catalog-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (name, data) => {
    mkdirSync(join(root, name, '..'), { recursive: true });
    writeFileSync(join(root, name), typeof data === 'string' ? data : JSON.stringify(data));
  };
  const row = (id, duration_iso, extra = {}) => ({ id, title: `Video ${id}`, description: '', publishedAt: '2026-09-21T12:00:00Z', duration_iso, ...extra });
  write('scripts/channel_videos_base.json', { fetchedAt: '2026-09-21', videos: [
    row('long1', 'PT20M'),
    // An old import flagged this hour-long upload as a Short.
    row('long2', 'PT1H2M', { is_short: true }),
    row('short1', 'PT45S', { is_short: true }),
    row('short2', 'PT50S'),
    row('orphan', 'PT40S'),
    row('badparent', 'PT30S'),
    row('gone', 'PT30S'),
  ] });
  write('frontend/src/data/excludedVideos.json', []);
  write('frontend/src/data/videoShortParents.json', { shorts: {
    short1: { parent: 'long1', method: 'description-link' },
    short2: { parent: 'long2', method: 'transcript-overlap' },
    badparent: { parent: 'orphan', method: 'manual' },
    gone: { parent: 'not-in-catalog', method: 'manual' },
  } });
  write('frontend/src/data/videoSummaries.json', { summaries: { long1: { summary: '  I explain the long video.  ', source: 'transcript' }, long2: { summary: '' } } });
  write('yt_videos_full.json', []);
  write('transcript_index.json', []);
  execFileSync(process.execPath, [resolve('scripts/generate_videos_data.mjs')], { env: { ...process.env, VIDEO_CATALOG_ROOT: root } });
  const output = JSON.parse(readFileSync(join(root, 'frontend/src/data/videos.json'), 'utf8'));
  const byId = Object.fromEntries(output.videos.map(v => [v.id, v]));
  assert.equal(byId.long2.is_short, false, 'uploads over three minutes are long-form');
  assert.equal(byId.short2.is_short, true);
  assert.equal(byId.short1.parent_id, 'long1');
  assert.equal(byId.short2.parent_id, 'long2');
  assert.equal(byId.badparent.parent_id, null, 'a Short is never the parent of another Short');
  assert.equal(byId.gone.parent_id, null, 'a parent missing from the catalog is ignored');
  assert.equal(byId.long1.parent_id, null);
  assert.equal(byId.long1.summary, 'I explain the long video.');
  assert.equal(byId.long2.summary, null);
  assert.equal(output.shortsWithParent, 2);
  assert.equal(output.videosWithSummary, 1);
});
