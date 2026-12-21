import { parseVideoDurationSeconds } from './videoMeta.js';
import { parseVideoChapters } from './videoChapters.js';

export function watchChapters(video) {
  const chapters = video.chapters?.length
    ? video.chapters
    : parseVideoChapters(video.full_description || video.description);
  const duration = parseVideoDurationSeconds(video.duration_iso || video.duration_formatted);
  return chapters.filter(({ seconds }) =>
    Number.isInteger(seconds) && seconds >= 0 && (!duration || seconds < duration)
  );
}

// A YouTube watch URL serves HTML. Only advertise the embeddable player when
// there is no direct media file. Keep one identity for the English recording
// even when the transcript, title and page URL are localized.
export function watchVideoSchema(video, pageUrl, title, description) {
  const url = new URL(pageUrl);
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    '@id': new URL(`/video/${video.id}/#video`, url).href,
    name: title,
    description: (description || title).slice(0, 5000),
    thumbnailUrl: video.thumbnail,
    uploadDate: video.upload_date || video.published_at,
    ...(parseVideoDurationSeconds(video.duration_iso) > 0 ? { duration: video.duration_iso } : {}),
    url: url.href,
    embedUrl: `https://www.youtube.com/embed/${video.id}`,
    inLanguage: 'en',
  };
}

// The older catalog grouped game and personal finance clips under training.
// Only override an imported topic on explicit title or hashtag evidence.
export function videoTopic({ title = '', description = '', category }) {
  const intro = description?.slice(0, 300) || '';
  if (/\bRoblox\b/i.test(title) || /#(Roblox|GameDevelopment)\b/i.test(intro)) return 'games';
  if (/\b(retire|retirement|investing|investment failure)\b/i.test(title) || /#PersonalFinance\b/i.test(intro)) return 'finance';
  if (/\b(speediance|speedience|gym monster)\b/i.test(title)) return 'speediance';
  if (/\b(Codex|Claude Code|MiniMax|Livecoding)\b/i.test(title)) return 'coding';
  return category || 'all';
}

export function newestFirst(a, b) {
  return b.published_at.localeCompare(a.published_at);
}

// Include the next and previous recordings in the same subject, then prioritize
// shared title terms. For ties, prefer videos from the same period.
export function relatedRecordings(video, catalog, count = 9) {
  const topic = catalog.filter(v => v.category === video.category).sort(newestFirst);
  const current = topic.findIndex(v => v.id === video.id);
  if (current < 0) return [];
  const terms = title => new Set(title.toLowerCase().match(/[a-z0-9]{4,}/g));
  const keywords = terms(video.title);
  return topic.flatMap((item, index) => {
    if (item.id === video.id) return [];
    const distance = Math.abs(current - index);
    const score = [...terms(item.title)].filter(word => keywords.has(word)).length;
    return [{ item, distance, score, adjacent: Number(distance === 1) }];
  }).sort((a, b) => b.adjacent - a.adjacent || b.score - a.score || a.distance - b.distance)
    .slice(0, count).map(({ item }) => item);
}
