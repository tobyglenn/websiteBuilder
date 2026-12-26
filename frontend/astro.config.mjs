// @ts-check
import { defineConfig } from 'astro/config';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';

import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import { loadVideoShortRedirects } from './src/lib/videoShortRedirects.mjs';

const blogRedirects = JSON.parse(readFileSync(new URL('./src/data/blog-redirects.json', import.meta.url), 'utf8'));
const untranslatedGuides = new Set(JSON.parse(readFileSync(new URL('./src/data/blog-untranslated-guides.json', import.meta.url), 'utf8')));
const SITE_URL = 'https://tobyonfitnesstech.com';

const EXCLUDED_SITEMAP_PATHS = [
  /^\/(?:(?:de|es|pt|hi)\/)?blog\/(?:2026-01-14-the-truth-about-whoop-5-is-it-really-smaller|whoop-vs-garmin-bjj-review|2026-01-16-whoop-vs-garmin-for-jiu-jitsu-strength-training-honest-review|speediance-vs-tonal-the-warranty-debate-uncovered)\/$/,
  /^\/(?:de\/|es\/|pt\/|hi\/)?(?:404|500|search)(?:\/|\.html)?$/,
  /^\/(?:de\/|es\/|pt\/|hi\/)?affiliate\/?$/,
  /^\/(?:de\/|es\/|pt\/|hi\/)?podcasts\/openclaw\/?$/,  // redirect pages (deleted 2026-07-04) -> /{locale}/podcasts/
  /^\/gear\/openclaw-mac-studio\/?$/,  // redirect page (removed 2026-07-30) -> /gear/openclaw-m1-mac-mini/
  /^\/(?:mma-rpg|gridbound-realms|bjj-buddy|nutritrack)\/?$/,
  /^\/(?:opengm|open-gm)\/?$/,  // short links -> /projects/open-gm/
  /^\/(?:(?:de|es|pt|hi)\/)?blog\/(?:2025-09-09-discover-the-truth-behind-workout-tech-transparency|i-pulled-260-pounds-on-the-speediance-2s-did-it-break|speediance-2s-260-lb-lat-pulldown|speediance-broke-partner-mode-lost-free-lift-feature|the-submission-that-could-have-ended-everything|why-running-might-have-saved-my-life)\/$/,
  /^\/(?:(?:de|es|pt|hi)\/)?blog\/mflx3omqzw\/$/,  // slug renamed 2026-09-30; old URLs render redirect pages
  /^\/(?:(?:de|es|pt|hi)\/)?videos\/all\.json\/$/,  // data endpoint backing the /videos/ "Load more" grid
];

const shouldIncludeInSitemap = (page) => {
  const pathname = new URL(page).pathname;
  const blogSlug = pathname.match(/^\/(?:de\/|es\/|pt\/|hi\/)?blog\/([^/]+)\/$/)?.[1];
  if (blogSlug && blogRedirects[blogSlug]) return false;
  const localizedBlog = pathname.match(/^\/(de|es|pt|hi)\/blog\/([^/]+)\/$/);
  if (localizedBlog && untranslatedGuides.has(localizedBlog[2])
    && !existsSync(new URL(`./src/generated/blog-translations/${localizedBlog[1]}/${localizedBlog[2]}.json`, import.meta.url))) {
    return false;
  }
  if (pathname === '/speediance/workouts/' && process.env.PUBLIC_WORKOUT_HUB_ENABLED !== 'true') {
    return false;
  }
  return !EXCLUDED_SITEMAP_PATHS.some((pattern) => pattern.test(pathname));
};

const sourceUrl = (path) => new URL(path, import.meta.url);

const isoFromDateOnly = (value) => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T12:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

const fileLastmod = (path) => {
  try {
    const file = sourceUrl(path);
    return existsSync(file) ? statSync(file).mtime.toISOString() : undefined;
  } catch {
    return undefined;
  }
};

const sitemapLastmodByPath = new Map();

const addLastmod = (pathname, lastmod) => {
  if (!pathname || !lastmod) return;
  sitemapLastmodByPath.set(pathname, lastmod);
};

const loadMarkdownBlogLastmods = () => {
  const blogDir = sourceUrl('./src/pages/blog/');
  if (!existsSync(blogDir)) return;

  for (const filename of readdirSync(blogDir)) {
    if (!filename.endsWith('.md')) continue;

    const slug = filename.replace(/\.md$/, '');
    const file = sourceUrl(`./src/pages/blog/${filename}`);
    const raw = readFileSync(file, 'utf8');
    const updatedMatch = raw.match(/^updated:\s*["']?(\d{4}-\d{2}-\d{2})["']?\s*$/m);
    const dateMatch = raw.match(/^date:\s*["']?(\d{4}-\d{2}-\d{2})["']?\s*$/m);
    addLastmod(`/blog/${slug}/`, isoFromDateOnly(updatedMatch?.[1] ?? dateMatch?.[1]) ?? statSync(file).mtime.toISOString());
  }
};

const loadMockBlogLastmods = () => {
  const mockFile = sourceUrl('./src/data/mock.js');
  if (!existsSync(mockFile)) return;

  const raw = readFileSync(mockFile, 'utf8');
  const slugMatches = [...raw.matchAll(/["']?slug["']?\s*:\s*["']([^"']+)["']/g)];

  for (let i = 0; i < slugMatches.length; i += 1) {
    const slug = slugMatches[i][1];
    const start = slugMatches[i].index ?? 0;
    const end = slugMatches[i + 1]?.index ?? raw.length;
    const entry = raw.slice(start, end);
    const dateMatch = entry.match(/["']?(?:published_at|date)["']?\s*:\s*["'](\d{4}-\d{2}-\d{2})["']/);

    addLastmod(`/blog/${slug}/`, isoFromDateOnly(dateMatch?.[1]) ?? statSync(mockFile).mtime.toISOString());
  }
};

loadMockBlogLastmods();
// Source-owned Markdown overrides fallback catalog rows, including their edit dates.
loadMarkdownBlogLastmods();
for (const locale of ['de', 'es', 'pt', 'hi']) {
  const directory = sourceUrl(`./src/generated/blog-translations/${locale}/`);
  if (!existsSync(directory)) continue;
  for (const filename of readdirSync(directory).filter(name => name.endsWith('.json'))) {
    const post = JSON.parse(readFileSync(new URL(filename, directory), 'utf8'));
    if (post.slug && Number.isFinite(Date.parse(post.translatedAt))) {
      addLastmod(`/${locale}/blog/${post.slug}/`, new Date(post.translatedAt).toISOString());
    }
  }
}

const LIVE_DATA_LASTMOD = [
  './src/data/homepageFitnessData.json',
  './src/data/bodyCompositionData.json',
  './src/data/garmin_processed_activities.json',
  './src/data/garmin_all_activities.json',
  './src/data/whoop-public-summary.json',
  './src/data/recentActivity.js',
].map(fileLastmod).filter(Boolean).sort().at(-1);

const sitemapLastmod = (item) => {
  const pathname = new URL(item.url).pathname;
  const base = pathname.replace(/^\/(?:es|de|pt|hi)(?=\/)/, '');
  if (base === '/games/') return '2026-12-21T19:50:15.000Z';
  if (/^\/(?:compare|games(?:\/journal(?:\/[^/]+)?)?|projects(?:\/(?:wild-rebellion|monstrum-world|ironvane-chronicle|lilly))?)\/$/.test(base)) {
    return '2026-10-13T18:00:00.000Z';
  }

  if (sitemapLastmodByPath.has(pathname)) {
    return sitemapLastmodByPath.get(pathname);
  }

  if (
    pathname === '/' ||
    pathname === '/about/' ||
    pathname === '/day/' ||
    pathname === '/fitness-age/' ||
    pathname === '/running/' ||
    pathname === '/transformation/' ||
    pathname === '/year-in-review/'
  ) {
    return LIVE_DATA_LASTMOD;
  }

  return item.lastmod;
};

// https://astro.build/config
export default defineConfig({
  site: SITE_URL,
  vite: {
    plugins: [tailwindcss()]
  },

  image: {
    domains: ['i.ytimg.com', 'tobyonfitnesstech.com'],
    remotePatterns: [
      { protocol: 'https', hostname: '**.ytimg.com' },
      { protocol: 'https', hostname: '**.youtube.com' },
    ],
  },

  trailingSlash: 'ignore',

  integrations: [
    react(),
    sitemap({
      filter: shouldIncludeInSitemap,
      i18n: {
        defaultLocale: 'en',
        locales: {
          en: 'en-US',
          de: 'de-DE',
          es: 'es-ES',
          pt: 'pt-BR',
          hi: 'hi-IN',
        },
      },
      namespaces: {
        xhtml: true,
      },
      serialize(item) {
        return {
          ...item,
          lastmod: sitemapLastmod(item),
        };
      },
    }),
  ],

  redirects: {
    '/affiliate': '/disclosure/',
    '/de/affiliate': '/de/disclosure/',
    '/es/affiliate': '/es/disclosure/',
    '/pt/affiliate': '/pt/disclosure/',
    '/hi/affiliate': '/hi/disclosure/',
    '/mma-rpg': 'https://clawdassistant85-netizen.github.io/mma-rpg/',
    '/gridbound-realms': 'https://clawdassistant85-netizen.github.io/gridbound-realms/',
    '/bjj-buddy': 'https://bjj-buddy.tobyonfitnesstech.com',
    '/nutritrack': 'https://nutritrack.tobyonfitnesstech.com',
    '/opengm': '/projects/open-gm/',
    '/open-gm': '/projects/open-gm/',
    // 404 fixes 2026-10-06: deleted OpenClaw podcast archive pages (2026-07-04)
    '/podcasts/openclaw': '/podcasts/',
    '/de/podcasts/openclaw': '/de/podcasts/',
    '/es/podcasts/openclaw': '/es/podcasts/',
    '/pt/podcasts/openclaw': '/pt/podcasts/',
    '/hi/podcasts/openclaw': '/hi/podcasts/',
    // 404 fix 2026-10-06: removed gear entry (2026-07-30), superseded by openclaw-m1-mac-mini
    '/gear/openclaw-mac-studio': '/gear/openclaw-m1-mac-mini/',
    // Old hand-typed PR page; the PR board at /prs/ reads the real data.
    '/pr': '/prs/',
    '/de/pr': '/de/prs/',
    '/es/pr': '/es/prs/',
    '/pt/pr': '/pt/prs/',
    '/hi/pr': '/hi/prs/',
    // Shorts listed on their long-form video's page (src/data/videoShortParents.json).
    ...loadVideoShortRedirects(),
  },

  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'es', 'pt', 'hi', 'de'],
    routing: {
      prefixDefaultLocale: false,
    }
  }
});
