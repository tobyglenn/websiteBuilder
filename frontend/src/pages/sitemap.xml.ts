import type { APIRoute } from 'astro';

// Static hosts serve .xml as XML, so an HTML meta-refresh here is not a redirect.
// Keep the legacy URL as an index of the same shard as /sitemap-index.xml.
export const GET: APIRoute = () => {
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?>' +
      '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      '<sitemap><loc>https://tobyonfitnesstech.com/sitemap-0.xml</loc></sitemap>' +
      '</sitemapindex>',
    {
      status: 200,
      headers: { 'Content-Type': 'application/xml; charset=utf-8' },
    },
  );
};
