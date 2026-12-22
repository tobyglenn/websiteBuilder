import type { APIRoute } from 'astro';
import { CANONICAL_BLOG_POSTS } from '../lib/blogPosts';
import videosData from '../data/videos.json';
import { isLikelyShortVideo } from '../lib/videoMeta.js';

const normalizeSearchText = (parts: unknown[]) =>
  parts
    .flatMap((part) => (Array.isArray(part) ? part : [part]))
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

export const GET: APIRoute = () => {
  const blogPosts = CANONICAL_BLOG_POSTS.map((post) => ({
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    category: post.category,
    tags: post.tags || [],
    published_at: post.published_at,
    searchText: normalizeSearchText([post.title, post.excerpt, post.category, post.tags]),
  }));

  // Shorts linked to a long-form video are not separate results: their titles
  // are searchable on the parent, whose page lists them.
  const catalog = videosData.videos || [];
  const shortTitles = new Map<string, string[]>();
  for (const video of catalog) {
    if (!video.parent_id) continue;
    shortTitles.set(video.parent_id, [...(shortTitles.get(video.parent_id) || []), video.title]);
  }

  // Result cards show at most a couple of lines of the description; the full
  // text stays searchable through searchText, so the preview is trimmed.
  const videos = catalog.filter((video) => !video.parent_id).map((video) => ({
    id: video.id,
    title: video.title,
    description: (video.description || '').slice(0, 160),
    category: video.category,
    thumbnail: video.thumbnail,
    duration_formatted: video.duration_formatted,
    published_at: (video.publishedAt || '').slice(0, 10),
    kind: isLikelyShortVideo(video) ? 'Short' : 'Video',
    searchText: normalizeSearchText([video.title, video.summary, video.description, video.category, video.tags, shortTitles.get(video.id)]),
  }));

  return new Response(JSON.stringify({ blogPosts, videos }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
