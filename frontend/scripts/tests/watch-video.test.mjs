import assert from 'node:assert/strict';
import { test } from 'node:test';
import { relatedRecordings, videoTopic, watchChapters, watchVideoSchema } from '../../src/lib/watchVideo.js';

const video = {
  id: 'M60UZI_Qm7A',
  upload_date: '2025-09-14T19:09:25Z',
  duration_iso: 'PT43S',
  thumbnail: 'https://i.ytimg.com/vi/M60UZI_Qm7A/maxresdefault.jpg',
};
const page = 'https://tobyonfitnesstech.com/video/M60UZI_Qm7A/';

test('watch page advertises the YouTube player and catalog thumbnail without claiming a media file', () => {
  const schema = watchVideoSchema(video, page, 'Comparison', 'Original description');
  assert.equal(schema['@type'], 'VideoObject');
  assert.equal(schema.url, page);
  assert.equal(schema.embedUrl, 'https://www.youtube.com/embed/M60UZI_Qm7A');
  assert.equal(schema.thumbnailUrl, video.thumbnail);
  assert.equal(schema.duration, 'PT43S');
  assert.equal(schema.uploadDate, video.upload_date);
  assert.equal(schema.description, 'Original description');
  assert.ok(!('contentUrl' in schema));
});

test('translated pages describe their own title and URL while identifying the English recording', () => {
  const translated = page.replace('/video/', '/es/video/');
  const schema = watchVideoSchema(video, translated, 'Comparación', 'Transcripción en español');
  assert.equal(schema['@id'], page + '#video');
  assert.equal(schema.url, translated);
  assert.equal(schema.name, 'Comparación');
  assert.equal(schema.description, 'Transcripción en español');
  assert.equal(schema.inLanguage, 'en');
});

test('chapter links stay within the recording and prefer supplied chapters over description timestamps', () => {
  const chapters = [0, 1450, 1696, 1740, 2040].map(seconds => ({ seconds }));
  assert.deepEqual(
    watchChapters({ chapters, duration_iso: 'PT28M16S', description: '1:00 - Other' }),
    chapters.slice(0, 2)
  );
  assert.deepEqual(watchChapters({ ...video, full_description: '0:00 - Intro\n0:43 - Past end' }), [
    { time: '0:00', seconds: 0, title: 'Intro' },
  ]);
});

test('unknown duration does not suppress real chapter starts or advertise a placeholder', () => {
  const item = { ...video, duration_iso: 'P0D', chapters: [{ seconds: 7 }] };
  assert.deepEqual(watchChapters(item), item.chapters);
  assert.ok(!('duration' in watchVideoSchema(item, page, 'Example')));
});

test('related recordings link both ways within topics without repeating the current video', () => {
  const videos = Array.from({ length: 20 }, (_, id) => ({
    id, category: id % 2 ? 'bjj' : 'training', title: 'Training session',
    published_at: `2026-01-${String(id + 1).padStart(2, '0')}`,
  }));
  const reached = new Set();
  for (const recording of videos) {
    const related = relatedRecordings(recording, videos, 4);
    assert.equal(new Set(related.map(v => v.id)).size, 4);
    for (const v of related) {
      assert.equal(v.category, recording.category);
      assert.notEqual(v.id, recording.id);
      reached.add(v.id);
    }
    if (recording.id === 8) assert.deepEqual(related.slice(0, 2).map(v => v.id), [10, 6]);
  }
  assert.equal(reached.size, videos.length);
});

test('the archive and grid use specific topics for games and finance, retaining ordinary product reviews', () => {
  assert.equal(videoTopic({ title: 'My Roblox project', category: 'coding' }), 'games');
  assert.equal(videoTopic({ description: 'More feedback #GameDevelopment #Shorts', category: 'training' }), 'games');
  assert.equal(videoTopic({ description: '#PersonalFinance', category: 'training' }), 'finance');
  assert.equal(videoTopic({ title: 'Speediance 2S worth the investment?' }), 'speediance');
  assert.equal(videoTopic({ title: 'Grappling', category: 'bjj' }), 'bjj');
});
