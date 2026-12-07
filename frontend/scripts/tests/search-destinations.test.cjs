const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = process.env.SITE_TEST_URL;

for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  for (const width of [390, 1440]) {
    test(`${engineName} ${width}: direct page search, locale and telemetry`, { skip: !base }, async () => {
      const browser = await engine.launch();
      try {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        await page.route('**/*', route => new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort());
        for (const [locale, query, target] of [['en', 'contact', 'contact'], ['de', 'Kontakt', 'contact'], ['es', 'aquí', 'start-here']]) {
          const prefix = locale === 'en' ? '' : `/${locale}`;
          await page.goto(`${base}${prefix}/`);
          await page.locator('header[data-header-ready]').waitFor();
          await page.waitForFunction(() => !!window.toftAnalytics);
          await page.evaluate(() => {
            window.searchEvents = [];
            window.toftAnalytics.capture = (event, properties) => window.searchEvents.push({ event, properties });
          });
          await page.keyboard.press('Control+k');
          await page.locator('[data-query]').fill(query);
          const result = page.locator(`a[data-result-type="page"][href="${prefix}/${target}/"]`);
          await result.waitFor();
          assert.equal(await result.getAttribute('data-result-position'), '1');
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
          await result.focus();
          await page.keyboard.press('Enter');
          await page.waitForURL(`${base}${prefix}/${target}/`);
          const events = await page.evaluate(() => window.searchEvents);
          assert.ok(events.some(x => x.event === 'search_performed' && x.properties.page_result_count === 1));
          assert.ok(events.some(x => x.event === 'search_result_click' && x.properties.content_type === 'page' && x.properties.position === 1));
          assert.equal(events.some(x => x.event === 'search_no_results'), false);
        }
      } finally { await browser.close(); }
    });
  }
}
