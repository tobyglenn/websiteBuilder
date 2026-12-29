const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = process.env.SITE_TEST_URL;

const query = 'late-match-qa';
const noMatch = 'no-match@example.invalid';
const videos = [
  { id: 'qa_short_01', title: 'Late Short', description: query, duration_formatted: '0:35', is_short: true },
  { id: 'qa_video_01', title: 'Late workout', description: query, duration_formatted: '12:00' },
];

async function openGrid(browser, path, width, routeCatalog) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(base).origin) return route.abort();
    if (url.pathname === '/videos/all.json') return routeCatalog(route);
    return route.continue();
  });
  await page.addInitScript(() => {
    window.gridEvents = [];
    const capture = (event, properties) => {
      if (['search_performed', 'search_no_results', 'search_result_click'].includes(event)) {
        window.gridEvents.push({ event, properties });
      }
    };
    window.posthog = { __SV: true, init() {}, register() {}, capture };
    window.toftAnalytics = { capture };
  });
  await page.goto(base + path, { waitUntil: 'domcontentloaded' });
  const grid = page.locator('[data-video-grid]:not([translate])');
  await grid.waitFor();
  const search = grid.getByRole('textbox');
  return { page, grid, search, errors };
}

async function checkIncomplete(page, grid) {
  // Wait beyond both the 300ms input debounce and the 700ms analytics debounce.
  await page.waitForTimeout(1200);
  assert.doesNotMatch(await grid.innerText(), /No videos found|Showing 0 of 0|0 results|Shorts \(0\)/);
  assert.deepEqual(await page.evaluate(() => window.gridEvents), []);
}

async function checkEvents(page, expected) {
  await page.waitForFunction(count => window.gridEvents.length >= count, expected.length);
  const events = await page.evaluate(() => window.gridEvents);
  assert.deepEqual(events.map(({ event, properties }) => [event, properties.search_query_length]), expected);
  assert.equal(events[0].properties.result_count, 1);
  for (const { properties } of events) assert.equal('search_query' in properties, false);
  for (const text of [query, noMatch]) assert.equal(JSON.stringify(events).includes(text), false);
}

for (const [name, engine] of Object.entries({ chromium, webkit })) {
  test(`${name}: delayed Shorts search, query privacy and category history`, { skip: !base }, async () => {
    const browser = await engine.launch();
    const gate = Promise.withResolvers();
    try {
      const { page, grid, search, errors } = await openGrid(
        browser, '/videos/?cat=shorts&source=qa', 390, async route => {
          await gate.promise;
          return route.fulfill({ json: { videos } });
        }
      );
      await grid.getByRole('button', { name: 'Shorts', exact: true, pressed: true }).waitFor();
      await grid.getByRole('status').filter({ hasText: 'Loading the full video library' }).waitFor();
      await search.fill(query);
      await checkIncomplete(page, grid);
      gate.resolve();
      const card = grid.locator('a[data-analytics-content-slug="qa_short_01"]');
      await card.waitFor();
      await checkEvents(page, [['search_performed', query.length]]);

      // Keep the current page open while its card-click handler records the event.
      await card.evaluate(link => link.addEventListener('click', e => e.preventDefault(), { once: true }));
      await card.click();
      await search.fill(noMatch);
      await grid.getByRole('heading', { name: 'No videos found' }).waitFor();
      await checkEvents(page, [
        ['search_performed', query.length],
        ['search_result_click', query.length],
        ['search_performed', noMatch.length],
        ['search_no_results', noMatch.length],
      ]);
      await grid.getByRole('button', { name: 'Clear', exact: true }).click();
      await grid.getByRole('button', { name: /^Hide Shorts/ }).click();
      await page.waitForURL(url => !url.searchParams.has('cat'));
      assert.equal(new URL(page.url()).searchParams.get('source'), 'qa');
      await grid.getByRole('button', { name: /^All \(\d+\)/, pressed: true }).waitFor();
      assert.equal(await card.count(), 0);
      await page.goBack();
      await page.waitForURL(url => url.searchParams.get('cat') === 'shorts');
      await grid.getByRole('button', { name: 'Shorts (1)', pressed: true }).waitFor();
      await card.waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
      assert.deepEqual(errors, []);
    } finally {
      gate.resolve();
      await browser.close();
    }
  });

  test(`${name}: retry preserves the localized page, filters and search after catalog errors`, { skip: !base }, async () => {
    const browser = await engine.launch();
    try {
      let attempts = 0;
      const { page, grid, search, errors } = await openGrid(browser, '/de/videos/', 1440, route => {
        attempts++;
        if (attempts === 1) return route.abort('internetdisconnected');
        if (attempts === 2) return route.fulfill({ status: 503, body: 'Unavailable' });
        if (attempts === 3) return route.fulfill({ json: { videos: [null] } });
        return route.fulfill({ json: videos });
      });
      const alert = grid.getByRole('alert').filter({ hasText: 'Videothek' });
      const retry = grid.getByRole('button', { name: 'Erneut versuchen' });
      await alert.waitFor();
      assert.ok(await grid.locator('a[data-analytics-content-type="video"]').count() > 0);
      await grid.getByRole('button', { name: /^Medium/ }).click();
      await search.fill(query);
      await checkIncomplete(page, grid);
      for (const attempt of [2, 3, 4]) {
        await Promise.all([page.waitForResponse('**/videos/all.json'), retry.click()]);
        if (attempt < 4) await alert.waitFor();
        assert.equal(attempts, attempt);
      }
      await grid.locator('a[data-analytics-content-slug="qa_video_01"]').waitFor();
      assert.equal(await alert.count(), 0);
      assert.equal(await search.inputValue(), query);
      await grid.getByRole('button', { name: /^Medium/, pressed: true }).waitFor();
      assert.equal(new URL(page.url()).pathname, '/de/videos/');
      await checkEvents(page, [['search_performed', query.length]]);
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  });
}
