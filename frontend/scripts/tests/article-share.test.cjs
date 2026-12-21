const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = process.env.SITE_TEST_URL;

for (const [name, engine] of Object.entries({ chromium, webkit })) {
  test(`${name}: article shares survive search navigation without client hydration`, { skip: !base }, async () => {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        return url.origin === new URL(base).origin && !url.pathname.includes('posthog')
          ? route.continue() : route.abort();
      });
      await page.addInitScript(() => {
        window.shares = [];
        window.toftAnalytics = { capture(event, props) {
          if (event === 'share_click') window.shares.push(props.platform);
        } };
        window.__TOFT_POSTHOG_READY__ = true;
        Object.defineProperty(navigator, 'clipboard', { value: {
          writeText: async value => { window.copiedUrl = value; },
        } });
      });
      await page.goto(`${base}/de/search/?q=Speediance`);
      for (let i = 0; i < 2; i++) {
        await page.locator('#blog-results a').first().click();
        await page.waitForURL(/\/blog\//);
        const group = page.locator('[data-share-url]');
        await group.waitFor();
        assert.equal(await page.locator('astro-island [data-share-url]').count(), 0);
        const url = await group.getAttribute('data-share-url');
        assert.equal(new URL(url).pathname, new URL(page.url()).pathname);
        for (const link of await group.locator('a').all()) {
          const params = new URL(await link.getAttribute('href')).searchParams;
          assert.equal(params.get('url') || params.get('u'), url);
        }
        if (i === 1) {
          await group.locator('button').click();
          await group.locator('button[aria-label="Link copied"]').waitFor();
          assert.equal(await page.evaluate(() => window.copiedUrl), url);
          assert.deepEqual(await page.evaluate(() => window.shares), ['copy_link']);
          await group.locator('button[aria-label="Copy link"]').waitFor();
        }
        await page.goBack();
        await page.locator('#blog-results a').first().waitFor();
      }
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  });
}
