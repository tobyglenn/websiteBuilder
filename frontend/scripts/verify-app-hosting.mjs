// After a Pages deployment, compare only the public HTML. Never submit data
// or access a visitor's saved journal during a release check.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const origin = 'https://tobyonfitnesstech.com';
const apps = ['bjj-buddy', 'nutritrack', 'gridbound-realms', 'mma-rpg'];

for (const app of apps) {
  const html = await readFile(new URL(`../public/${app}/index.html`, import.meta.url));
  for (const suffix of ['', 'index.html', '?from=projects']) {
    const path = `/${app}/${suffix}`;
    const response = await fetch(origin + path, {
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
    assert.equal(response.status, 200, `${path} returned HTTP ${response.status}`);
    assert.match(response.headers.get('content-type') ?? '', /^text\/html\b/i);
    assert.match(
      response.headers.get('cache-control') ?? '',
      /(?:^|,)\s*no-transform\s*(?:,|$)/i,
      `${path} is missing Cloudflare's no-transform rule`
    );
    const body = Buffer.from(await response.arrayBuffer());
    assert.ok(body.equals(html), `${path} HTML differs from the checked-out app`);
    assert.doesNotMatch(
      body.toString(),
      /cloudflareinsights\.com|\/cdn-cgi\/l\/email-protection|email-decode\.min\.js|posthog-analytics|clarity\.ms/i
    );
    console.log('Verified', path);
  }
}
