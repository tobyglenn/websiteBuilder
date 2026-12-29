// A guide is part of the site. The five apps have their own document, CSP
// and storage scope, so never let ClientRouter transplant their markup.
export const standaloneApps = ['nutritrack', 'bjj-buddy', 'open-gm', 'mma-rpg', 'gridbound-realms'];
export const isAppPath = (path) => {
  if (typeof path !== 'string') return false;
  const pathname = path.split(/[?#]/, 1)[0];
  return standaloneApps.some(slug => pathname === '/' + slug || pathname.startsWith('/' + slug + '/'));
};
export const localizedGuides = ['wild-rebellion', 'monstrum-world', 'ironvane-chronicle', 'lilly'];

export const projectGuide = (slug, locale = 'en') => {
  if (slug === 'markdown-shelf') return '/markdown-shelf/';
  const prefix = locale === 'en' || !localizedGuides.includes(slug) ? '' : '/' + locale;
  return `${prefix}/projects/${slug}/`;
};

export function projectLaunch(slug) {
  if (slug === 'one-peter-memory') return '/one-peter-memory/';
  return standaloneApps.includes(slug) ? `/${slug}/` : undefined;
}

export const publicProjects = {
  'markdown-shelf': 'tobyglenn/markdown-shelf',
  'pokemon-go-automation': 'tobyglenn/pokemon-go-automation',
  'open-gm': 'tobyglenn/open-gm',
  'mma-rpg': 'clawdassistant85-netizen/mma-rpg',
  'gridbound-realms': 'clawdassistant85-netizen/gridbound-realms',
};
