import { readFile, writeFile, readdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import redirects from '../src/data/blog-redirects.json' with { type: 'json' };

export function canonicalBlogHref(value) {
  const match = value.match(/^(https?:\/\/(?:www\.)?tobyonfitnesstech\.com)?(\/(?:de\/|es\/|pt\/|hi\/)?blog\/)([^/?#]+)\/?([?#].*)?$/);
  if (!match || !redirects[match[3]]) return value;
  return `${match[1] ? 'https://tobyonfitnesstech.com' : ''}${match[2]}${redirects[match[3]]}/${match[4] || ''}`;
}

// Only shorten article and video anchors that point to a generated redirect.
// This preserves language-specific pages as soon as a translation is available.
async function publishedRedirects(directory) {
  const routes = new Map();
  for (const path of await readdir(directory, { recursive: true })) {
    const page = path.replaceAll('\\', '/');
    if (!/^(?:(?:de|es|hi|pt)\/)?(?:blog|video)\/[\w-]+\/index\.html$/.test(page)) continue;
    const html = await readFile(join(directory, path), 'utf8');
    const to = html.match(/<meta http-equiv="refresh" content="0;url=(\/(?:(?:de|es|hi|pt)\/)?(?:blog|video)\/[\w-]+\/)">/i)?.[1];
    if (to) routes.set('/' + page.slice(0, -'index.html'.length), to);
  }
  return routes;
}

export function directArticleLinks(html, routes) {
  return html.replace(/(<a\b[^>]*?\shref=)(["'])(.*?)\2/gi, (original, prefix, quote, value) => {
    const match = value.match(/^(https?:\/\/(?:www\.)?tobyonfitnesstech\.com)?(\/[^?#]+)([?#].*)?$/i);
    if (!match) return original;
    const destination = routes.get(match[2].replace(/\/?$/, '/'));
    if (!destination) return original;
    const origin = match[1] ? 'https://tobyonfitnesstech.com' : '';
    return prefix + quote + origin + destination + (match[3] || '') + quote;
  });
}

async function rewriteDirectory(directory, routes) {
  let changed = 0;
  for (const entry of await readdir(directory, {withFileTypes:true})) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) { changed += await rewriteDirectory(path, routes); continue; }
    if (!/\.(html|xml)$/.test(entry.name)) continue;
    const source = await readFile(path, 'utf8');
    // Update link attributes and RSS item URLs, leaving prose and old-route
    // metadata intact. Query strings, fragments and language prefixes survive.
    const canonical = source.replace(/\bhref=(['"])(.*?)\1/g, (_, quote, href) => `href=${quote}${canonicalBlogHref(href)}${quote}`)
      .replace(/<(link|guid)(\s[^>]*)?>(https?:\/\/[^<]+)<\/\1>/g,
        (_, tag, attrs, url) => `<${tag}${attrs || ''}>${canonicalBlogHref(url)}</${tag}>`);
    const output = path.endsWith('.html') ? directArticleLinks(canonical, routes) : canonical;
    if (output !== source) { await writeFile(path, output); changed++; }
  }
  return changed;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const directory = resolve(process.argv[2] || 'dist');
  const routes = await publishedRedirects(directory);
  console.log(JSON.stringify({canonicalizedBlogLinksInFiles:await rewriteDirectory(directory, routes)}));
}
