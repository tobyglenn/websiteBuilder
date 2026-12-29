const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = process.env.SITE_TEST_URL;

for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  for (const width of [390, 1440]) {
    test(`${engineName} ${width}: Arabic locale and pre-hydration translation hold`, { skip: !base }, async () => {
      const browser = await engine.launch();
      let release;
      try {
        const page = await browser.newPage({ locale: 'ar-EG', viewport: { width, height: 900 } });
        page.setDefaultTimeout(15000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('console', message => {
          if (message.type() === 'error' && /hydration|hydrated|Minified React error|server rendered HTML/i.test(message.text())) errors.push(message.text());
        });
        const gate = new Promise(resolve => { release = resolve; });
        let paused;
        const waiting = new Promise(resolve => { paused = resolve; });
        await page.route('**/*', async route => {
          const url = new URL(route.request().url());
          if (url.origin !== new URL(base).origin) return route.abort();
          if (/\/_astro\/VideoGrid\.[^/]+\.js$/.test(url.pathname)) { paused(); await gate; }
          return route.continue();
        });
        await page.goto(`${base}/videos/`, { waitUntil: 'domcontentloaded' });
        let timer;
        try {
          await Promise.race([waiting, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('VideoGrid bundle was not intercepted')), 15000); })]);
        } finally { clearTimeout(timer); }
        const grid = page.locator('[data-video-grid]');
        assert.equal(await grid.getAttribute('translate'), 'no');
        const originalViews = (await grid.innerText()).match(/\b([1-9]\d{0,2}) views\b/)?.[0];
        assert.ok(originalViews, 'must exercise the sub-1000 formatter branch');
        assert.equal(await page.evaluate(() => (123).toLocaleString('en-US')), '123');
        // WebKit's default Intl locale can remain the host locale despite a
        // Playwright context locale; Chromium exercises the actual mismatch.
        const localizedNumber = await page.evaluate(() => (123).toLocaleString('ar-EG'));
        assert.match(localizedNumber, /[\u0660-\u0669]/);
        if (engineName === 'chromium') assert.match(await page.evaluate(() => (123).toLocaleString()), /[\u0660-\u0669]/);
        const mutation = await grid.evaluate(root => {
          const target = root.querySelector('button');
          const held = target.closest('[translate]')?.getAttribute('translate') === 'no';
          if (!held) target.firstChild.nodeValue = '\u5168\u90e8';
          return { held, changed: target.textContent.includes('\u5168\u90e8') };
        });
        assert.deepEqual(mutation, { held: true, changed: false });
        release();
        await page.waitForFunction(() => document.querySelector('[data-video-grid]')?.getAttribute('translate') === null);
        const viewText = await grid.innerText();
        assert.ok(viewText.includes(originalViews));
        assert.doesNotMatch(viewText, /[\u0660-\u0669]/);
        const topics = grid.getByRole('group', { name: 'Filter videos by topic' });
        const duration = grid.getByRole('group', { name: 'Filter by duration' });
        await grid.getByRole('status').filter({ hasText: 'Showing' }).waitFor();
        if (width === 390) {
          assert.ok(await topics.evaluate(row => row.clientHeight <= 60 && row.scrollWidth > row.clientWidth));
          assert.ok(await duration.evaluate(row => row.clientHeight <= 50 && row.scrollWidth <= row.clientWidth + 1));
          assert.ok((await grid.locator('a[data-analytics-content-type="video"]').first().boundingBox()).y < 720);
          await topics.locator('button').first().press('End');
          assert.ok(await topics.evaluate(row => {
            const end = row.lastElementChild;
            return end === document.activeElement && end.getBoundingClientRect().right <= row.getBoundingClientRect().right + 1;
          }));
          await topics.locator('button').last().press('Home');
          assert.ok(await topics.evaluate(row => row.firstElementChild === document.activeElement && row.scrollLeft < 1));
        }
        await page.getByRole('button', { name: /^BJJ/ }).click();
        await page.waitForURL(/cat=bjj/);
        assert.ok(await grid.locator('a[data-analytics-content-type="video"]').count());
        const search = grid.getByPlaceholder(/Search/i);
        await search.fill('zzqnovalidmatch20261214');
        await page.waitForFunction(() => document.querySelector('[data-video-grid]')?.textContent.includes('No videos'));
        await search.fill('');
        await page.waitForFunction(() => document.querySelectorAll('[data-video-grid] a[data-analytics-content-type="video"]').length > 0);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
        assert.deepEqual(errors, []);
      } finally {
        release?.();
        await browser.close();
      }
    });
  }
}
