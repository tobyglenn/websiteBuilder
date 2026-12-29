import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

// Guides rewritten on December 23, 2026 are English-only until new translations exist.
const untranslatedGuides = new Set(JSON.parse(readFileSync(new URL('../../src/data/blog-untranslated-guides.json', import.meta.url), 'utf8')));

test('consolidated articles retain routes but leave English and translated listings', async () => {
  const server = await createServer({root:fileURLToPath(new URL('../../',import.meta.url)),appType:'custom',logLevel:'silent',server:{middlewareMode:true}});
  try {
    const {MANUAL_REDIRECTS}=await server.ssrLoadModule('/src/lib/blogSlugRedirects.ts');
    const {BLOG_POSTS,BLOG_REDIRECTS,CANONICAL_BLOG_POSTS}=await server.ssrLoadModule('/src/lib/blogPosts.ts');
    const {getLocalizedBlogPosts}=await server.ssrLoadModule('/src/lib/localizedBlogPosts.ts');
    for (const [slug, destination] of Object.entries(BLOG_REDIRECTS)) {
      assert.ok(!Object.hasOwn(BLOG_REDIRECTS, destination), `redirect chain from ${slug} through ${destination}`);
    }
    for(const [oldSlug,target] of Object.entries(MANUAL_REDIRECTS)) {
      // Merged Markdown posts with no catalog row get a redirect-only route in src/pages/blog/[slug].astro.
      assert.ok(BLOG_POSTS.some(p=>p.slug===oldSlug) || CANONICAL_BLOG_POSTS.some(p=>p.slug===target),`retained old route: ${oldSlug}`);
      assert.equal(BLOG_REDIRECTS[oldSlug],target);
      assert.ok(CANONICAL_BLOG_POSTS.some(p=>p.slug===target),`English destination exists: ${target}`);
      assert.ok(!CANONICAL_BLOG_POSTS.some(p=>p.slug===oldSlug));
      for(const locale of ['de','es','pt','hi']) {
        const posts=getLocalizedBlogPosts(locale);
        if (!untranslatedGuides.has(target)) assert.ok(posts.some(p=>p.slug===target),`${locale} destination exists: ${target}`);
        assert.ok(!posts.some(p=>p.slug===oldSlug),`${locale} listing excludes ${oldSlug}`);
      }
    }
  } finally { await server.close(); }
});
