import assert from 'node:assert/strict';
import test from 'node:test';
import { GET } from '../../src/pages/sitemap.xml.ts';

test('legacy sitemap URL returns an XML sitemap index, never an HTML redirect', async () => {
  const response = await GET({});
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^application\/xml/);
  const body = await response.text();
  assert.match(body, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
  assert.match(body, /<sitemapindex xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
  assert.match(body, /<sitemap><loc>https:\/\/tobyonfitnesstech.com\/sitemap-0.xml<\/loc><\/sitemap>/);
  assert.doesNotMatch(body, /<!doctype|<meta|<body|noindex/i);
  assert.doesNotMatch(body, /<loc>[^<]*sitemap-index\.xml/);
});
