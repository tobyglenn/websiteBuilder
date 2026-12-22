// Shorts linked to a long-form parent (videos.json `parent_id`, from
// src/data/videoShortParents.json) no longer get their own watch page. Their
// old URLs redirect to the parent's page, which lists them. astro.config.mjs
// spreads this map into `redirects`, so the stubs stay out of the sitemap.
import { existsSync, readFileSync } from 'node:fs';
import { isCurrentTranslation } from './videoTranscriptValidation.mjs';

export const VIDEO_TRANSLATION_LOCALES = ['de', 'es', 'pt', 'hi'];

// videos: catalog rows. hasLocalePage(video, locale): whether that video has a
// localized transcript page (src/pages/[locale]/video/[id].astro).
export function videoShortRedirects(videos, hasLocalePage = () => false) {
  const byId = new Map(videos.map((video) => [video.id, video]));
  const redirects = {};
  for (const video of videos) {
    const parent = video.parent_id && byId.get(video.parent_id);
    if (!parent || parent.parent_id || parent.id === video.id) continue;
    redirects[`/video/${video.id}`] = `/video/${parent.id}/`;
    for (const locale of VIDEO_TRANSLATION_LOCALES) {
      if (!hasLocalePage(video, locale)) continue;
      redirects[`/${locale}/video/${video.id}`] = hasLocalePage(parent, locale)
        ? `/${locale}/video/${parent.id}/`
        : `/video/${parent.id}/`;
    }
  }
  return redirects;
}

const readJson = (url) => (existsSync(url) ? JSON.parse(readFileSync(url, 'utf8')) : null);

export function loadVideoShortRedirects(srcDir = new URL('../', import.meta.url)) {
  const catalog = readJson(new URL('data/videos.json', srcDir));
  const hasLocalePage = (video, locale) => {
    const source = readJson(new URL(`data/video-transcripts/${video.id}.json`, srcDir));
    const translation = readJson(new URL(`generated/video-transcripts/${locale}/${video.id}.json`, srcDir));
    return translation?.locale === locale && isCurrentTranslation(source, translation, video.title);
  };
  return videoShortRedirects(catalog?.videos || [], hasLocalePage);
}
