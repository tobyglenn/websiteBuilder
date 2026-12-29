const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');

const base = process.env.SITE_TEST_URL;
const missing = 'no-article-qa-391@example.invalid';

async function openArchive(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => new URL(route.request().url()).origin === new URL(base).origin
    ? route.continue() : route.abort());
  await page.addInitScript(() => {
    window.blogDocumentToken = crypto.randomUUID();
    window.blogSignals = [];
    // Back can restore the filter on the outgoing DOM before Astro swaps
    // the document for a different query string. Wait for that swap too.
    window.blogTransitionPending = false;
    document.addEventListener('astro:before-preparation', () => { window.blogTransitionPending = true; });
    document.addEventListener('astro:page-load', () => { window.blogTransitionPending = false; });
    window.toftAnalytics = { capture(event, props) { window.blogSignals.push({ event, props }); } };
    window.__TOFT_POSTHOG_READY__ = true;
  });
  return { page, errors };
}

async function checkArchive(page, category = 'All') {
  await page.waitForFunction(() => window.blogTransitionPending === false);
  await page.locator('[data-blog-index][data-blog-ready]').waitFor({ state: 'attached' });
  await page.locator(`[data-cat-btn="${category}"][aria-pressed="true"]`).waitFor();
  assert.equal(await page.locator('[data-cat-btn][aria-pressed="true"]').count(), 1);
  const cards = await page.locator('[data-post-card]:visible').evaluateAll(items =>
    items.map(item => ({ path: item.querySelector('a').pathname, category: item.dataset.category })));
  assert.ok(cards.length > 0);
  assert.equal(new Set(cards.map(card => card.path)).size, cards.length);
  if (category !== 'All') assert.ok(cards.every(card => card.category === category));
  assert.equal(await page.locator('[data-no-results]').isVisible(), false);
  return cards.length;
}

async function checkEmptySearch(page, useKeyboard) {
  const input = page.locator('[data-blog-search]');
  await input.fill(missing);
  await page.locator('[data-no-results][role="status"]').waitFor();
  assert.equal(await page.locator('[data-blog-group]:visible, [data-post-card]:visible').count(), 0);
  assert.equal(new URL(page.url()).searchParams.get('q'), missing);
  if (useKeyboard) await input.press('Escape');
  else await page.locator('[data-blog-clear]').click();
  assert.equal(await input.inputValue(), '');
  assert.equal(await input.evaluate(field => field === document.activeElement), true);
  assert.equal(new URL(page.url()).searchParams.has('q'), false);
  assert.equal(await page.evaluate(value => JSON.stringify(window.blogSignals).includes(value), missing), false);
}

for (const [name, engine, width] of [['chromium', chromium, 390], ['webkit', webkit, 1440]]) {
  test(`${name}: one article topic row, deep links and reading position on phones`, { skip: !base }, async () => {
    const browser = await engine.launch();
    try {
      const { page, errors } = await openArchive(browser, 390);
      await page.goto(base + '/blog/#The%20Long%20Game');
      await checkArchive(page, 'The Long Game');
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => {
        const row = document.querySelector('#category-filters').getBoundingClientRect();
        const active = document.querySelector('[data-cat-btn][aria-pressed="true"]').getBoundingClientRect();
        return active.left >= row.left - 1 && active.right <= row.right + 1;
      });
      assert.equal(await page.evaluate(() => scrollY), 0);
      for (const prefix of ['', '/es']) {
        await page.goto(base + prefix + '/blog/');
        await checkArchive(page);
        await page.evaluate(() => document.fonts.ready);
        const row = page.locator('#category-filters');
        assert.ok(await row.evaluate(el => el.clientHeight <= 60 && el.scrollWidth > el.clientWidth));
        assert.ok(await row.evaluate(el => [...el.querySelectorAll('[data-cat-btn]')].every(button =>
          button.dataset.catBtn === 'All' || [...document.querySelectorAll('[data-post-card]')]
            .some(card => card.dataset.category === button.dataset.catBtn))));
        assert.equal(await page.locator('[data-blog-journal]').getAttribute('href'), prefix + '/games/journal/');
        // Travel past the last row of the filtered list on translated pages.
        const position = await page.evaluate(() => {
          scrollTo({ top: 4100, behavior: 'instant' });
          return scrollY;
        });
        await page.waitForFunction(() => document.querySelector('#category-filters').getBoundingClientRect().bottom <= 130);
        await page.locator('[data-cat-btn="Build Logs"]').click();
        await checkArchive(page, 'Build Logs');
        await page.waitForFunction(() => {
          const rail = document.querySelector('#category-filters').getBoundingClientRect();
          const first = [...document.querySelectorAll('[data-post-card]')].find(el => el.offsetHeight);
          const top = first.getBoundingClientRect().top;
          return top >= rail.bottom && top < 285;
        });
        await page.goBack();
        await checkArchive(page);
        await page.waitForFunction(y => Math.abs(scrollY - y) < 5, position);
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        assert.ok(await page.evaluate(y => Math.abs(scrollY - y) < 5, position));
      }
      await page.setViewportSize({ width: 320, height: 568 });
      await page.evaluate(() => scrollTo({ top: 1000, behavior: 'instant' }));
      await page.waitForFunction(() => document.querySelector('#category-filters').getBoundingClientRect().bottom < 0);
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  });

  test(`${name}: article category links, Back, header navigation and keyboard filtering`, { skip: !base }, async () => {
    const browser = await engine.launch();
    try {
      const { page, errors } = await openArchive(browser, width);
      await page.goto(base + '/blog/');
      const total = await checkArchive(page);
      const token = await page.evaluate(() => window.blogDocumentToken);
      const reports = page.locator('[data-cat-btn="Field Reports"]');
      await reports.press('Enter');
      await page.waitForURL('**/blog/#Field%20Reports');
      await checkArchive(page, 'Field Reports');
      const article = page.locator('[data-post-card]:visible :is(h2,h3,h4) a').first();
      const url = await article.evaluate(link => link.href);
      await article.click();
      await page.waitForURL(url);
      await page.locator('a[href="/blog/#Field%20Reports"]').click();
      await checkArchive(page, 'Field Reports');
      await page.goBack();
      await page.waitForURL(url);
      await page.locator('a[href="/blog/#Field%20Reports"]').waitFor();
      await page.goBack();
      await checkArchive(page, 'Field Reports');
      await page.goForward();
      await page.waitForURL(url);
      await page.locator('a[href="/blog/#Field%20Reports"]').waitFor();
      if (width < 600) await page.locator('[data-mobile-menu-open]:visible').click();
      const surface = width < 600 ? 'mobile' : 'desktop';
      await page.locator(`a[data-navigation-surface="${surface}"][href="/blog/"]`).click();
      assert.equal(await checkArchive(page), total);
      assert.equal(await page.evaluate(() => window.blogDocumentToken), token);
      await checkEmptySearch(page, true);
      await reports.click();
      await page.waitForURL('**/blog/#Field%20Reports');
      await checkArchive(page, 'Field Reports');
      const signals = await page.evaluate(() => window.blogSignals
        .filter(x => x.event === 'filter_changed' && x.props.filter_type === 'blog_category')
        .map(x => x.props.filter_value));
      assert.deepEqual(signals, ['Field Reports', 'Field Reports']);
      await page.reload();
      await checkArchive(page, 'Field Reports');
      await page.goto(base + '/blog/?source=qa&category=AI%20Tech');
      await checkArchive(page, 'Build Logs');
      await checkEmptySearch(page, false);
      assert.equal(new URL(page.url()).searchParams.get('source'), 'qa');
      await reports.click();
      await page.waitForURL('**/blog/?source=qa#Field%20Reports');
      await checkArchive(page, 'Field Reports');
      await page.goBack();
      await checkArchive(page, 'Build Logs');
      for (const hash of ['#%E0%A4%A', '#unsupported']) {
        await page.goto(base + '/blog/' + hash);
        assert.equal(await checkArchive(page), total);
      }
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  });

  test(`${name}: translated article links, filtering and clearing searches`, { skip: !base }, async () => {
    const browser = await engine.launch();
    try {
      const { page, errors } = await openArchive(browser, width);
      for (const locale of ['de', 'es', 'hi', 'pt']) {
        const path = `/${locale}/blog/`;
        await page.goto(base + path);
        const total = await checkArchive(page);
        const token = await page.evaluate(() => window.blogDocumentToken);
        const article = page.locator('[data-post-card]:visible :is(h2,h3) a').first();
        const title = (await article.innerText()).trim();
        const category = await article.evaluate(link => link.closest('[data-post-card]').dataset.category);
        await article.click();
        await page.locator(`a[href="${path}?category=${encodeURIComponent(category)}"]`).click();
        await checkArchive(page, category);
        assert.equal(await page.evaluate(() => window.blogDocumentToken), token);
        await page.locator('[data-blog-search]').fill(title);
        assert.equal(await checkArchive(page, category), 1);
        await page.reload();
        assert.equal(await checkArchive(page, category), 1);
        assert.equal(await page.locator('[data-blog-search]').inputValue(), title);
        await checkEmptySearch(page, false);
        await checkArchive(page, category);
        await page.locator('[data-cat-btn="The Numbers"]').click();
        await page.waitForURL('**/blog/#The%20Numbers');
        await checkArchive(page, 'The Numbers');
        await page.locator('[data-cat-btn="All"]').click();
        await page.waitForURL(base + path);
        assert.equal(await checkArchive(page), total);
      }
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  });
}
