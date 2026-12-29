const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');

const base = process.env.SITE_TEST_URL;
const slide = '[data-slide][aria-current="true"]';

async function onSite(engine, width, motion, run) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: motion,
      serviceWorkers: 'block',
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // Suppress external embeds and tracking. The app must work on its own.
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== new URL(base).origin) return route.abort();
      return route.continue();
    });
    await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
    await page.locator('.home-lab[data-ready]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await run(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

const slug = page => page.locator(slide).getAttribute('data-analytics-content-slug');
const checkFeature = async page => {
  const id = await page.locator('.yt-cover').getAttribute('data-analytics-content-slug');
  assert.equal(await page.locator('.yt-cover').getAttribute('href'), '/video/' + id + '/');
  assert.equal(await page.locator('.yt-cta').getAttribute('href'), '/video/' + id + '/');
  assert.equal(await page.locator('.yt-source').getAttribute('href'), 'https://www.youtube.com/watch?v=' + id);
  return id;
};

for (const engine of [chromium, webkit]) {
  test(engine.name() + ' cycles the complete video selection without stale artwork, titles or destinations',
    { skip: !base, timeout: 60000 }, async () => {
      await onSite(engine, 390, 'reduce', async page => {
        const choices = await page.locator('[data-features]').evaluate(el => JSON.parse(el.dataset.features));
        assert.ok(choices.length > 1);
        const seen = new Set();
        let first;
        for (let i = 0; i <= choices.length; i++) {
          if (i) await page.reload({ waitUntil: 'domcontentloaded' });
          await page.locator('#youtube[data-ready]').waitFor();
          const id = await checkFeature(page);
          const choice = choices.find(item => item.id === id);
          assert.ok(choice);
          assert.equal(await page.locator('.yt-title').textContent(), choice.title);
          assert.equal(await page.locator('.yt-copy p').textContent(), choice.description);
          assert.equal(await page.locator('.yt-cover .yt-time').textContent(), choice.duration);
          assert.ok((await page.locator('.yt-cover img').getAttribute('src')).includes('/' + id + '/'));
          assert.ok((await page.locator('.yt-cover').getAttribute('aria-label')).includes(choice.title));
          if (i === choices.length) assert.equal(id, first);
          else {
            first ??= id;
            assert.ok(!seen.has(id));
            seen.add(id);
          }
        }
        assert.equal(seen.size, choices.length);
      });
    });

  test(engine.name() + ' rotates only the small highlight, honors pause and changes the video on return',
    { skip: !base, timeout: 85000 }, async () => {
      await onSite(engine, 390, 'no-preference', async page => {
        await page.mouse.move(1, 1);
        const video = await checkFeature(page);
        const first = await slug(page);
        const size = await page.locator(slide + ' img').boundingBox();
        assert.ok(size.width < 140 && size.height < 130);
        const seen = new Set([first]);
        // Exercise the actual timer, visibility observer, snap points and smooth scrolling.
        for (let step = 0; step < 2; step++) {
          await page.waitForFunction(previous => {
            const card = document.querySelector('[data-slide][aria-current="true"]');
            return card && !previous.includes(card.dataset.analyticsContentSlug);
          }, [...seen], { timeout: 18000 });
          seen.add(await slug(page));
          assert.equal(await checkFeature(page), video);
        }
        const pause = page.locator('[data-spotlight] [data-pause]');
        await pause.click();
        assert.equal(await pause.getAttribute('data-paused'), '');
        const held = await slug(page);
        await page.locator('.home-intro h1').click();
        await page.waitForTimeout(11300);
        assert.equal(await slug(page), held);
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.locator('#youtube[data-ready]').waitFor();
        assert.notEqual(await checkFeature(page), video);
        assert.notEqual(await slug(page), held);
        assert.equal(await pause.getAttribute('data-paused'), '');
        await pause.click();
        const resumed = await slug(page);
        await page.waitForFunction(previous => {
          const card = document.querySelector('[data-slide][aria-current="true"]');
          return card && card.dataset.analyticsContentSlug !== previous;
        }, resumed, { timeout: 18000 });
      });
    });

  test(engine.name() + ' leaves a single shortcut row while reading and restores navigation on demand',
    { skip: !base, timeout: 40000 }, async () => {
      await onSite(engine, 390, 'no-preference', async page => {
        const copy = await page.locator('.yt-copy').boundingBox();
        const poster = await page.locator('.yt-cover').boundingBox();
        assert.ok(copy.y + copy.height <= poster.y);
        // The site works when all external thumbnails are unavailable.
        await page.waitForFunction(() => document.querySelector('.yt-cover img').hidden);
        const id = await checkFeature(page);
        assert.match(await page.locator('.yt-cover img').getAttribute('src'),
          new RegExp('/' + id + '/hqdefault\\.jpg'));
        const shortcutsOnly = () => page.waitForFunction(() =>
          document.querySelector('[data-site-header]').getBoundingClientRect().bottom <= 1 &&
          Math.abs(document.querySelector('[data-home-tabs]').getBoundingClientRect().top) <= 1,
        null, { timeout: 5000 });
        const expanded = () => page.waitForFunction(() =>
          Math.abs(document.querySelector('[data-site-header]').getBoundingClientRect().top) < 1 &&
          Math.abs(document.querySelector('[data-home-tabs]').getBoundingClientRect().top - 65) < 1,
        null, { timeout: 5000 });
        await page.mouse.move(12, 640);
        await page.mouse.wheel(0, 680);
        await shortcutsOnly();
        assert.equal(new URL(page.url()).hash, '');
        await page.mouse.wheel(0, -85);
        await expanded();
        await page.mouse.wheel(0, 140);
        await shortcutsOnly();
        await page.keyboard.press('Tab');
        await page.waitForFunction(() => !document.body.hasAttribute('data-reading-home'));
        await page.locator('[data-home-link="tools"]').click();
        await expanded();
        assert.equal(new URL(page.url()).hash, '#tools');
      });
    });

  test(engine.name() + ' keeps phone shortcuts visible without capturing vertical scroll',
    { skip: !base, timeout: 40000 }, async () => {
      await onSite(engine, 320, 'no-preference', async page => {
        await page.locator('[data-home-link="games"]').click();
        await page.waitForFunction(() => {
          const bar = document.querySelector('[data-home-tabs]').getBoundingClientRect();
          const panel = document.querySelector('#games').getBoundingClientRect();
          return bar.top >= 64 && bar.top < 70 && panel.top >= bar.bottom - 1 && panel.top < bar.bottom + 5;
        }, null, { timeout: 5000 });
        assert.equal(new URL(page.url()).hash, '#games');
        // Scrolling into another section must leave the chosen link in history.
        for (const [id, mode] of [['training', 'running'], ['tools', 'tools'], ['youtube', 'youtube']]) {
          await page.locator('#' + id).evaluate(node => node.scrollIntoView({ behavior: 'instant' }));
          await page.waitForFunction(mode => {
            const current = document.querySelector('[data-home-link][aria-current="location"]');
            const box = current?.getBoundingClientRect();
            return current?.dataset.homeLink === mode && box.left >= -1 && box.right <= innerWidth + 1;
          }, mode, { timeout: 5000 });
          const bounds = await page.locator('#' + id).evaluate(node => {
            const bar = document.querySelector('[data-home-tabs]').getBoundingClientRect();
            return [bar.top, node.getBoundingClientRect().top - bar.bottom];
          });
          assert.ok(bounds[0] >= 64 && bounds[1] >= -1 && bounds[1] < 5, mode + ' ' + bounds);
          assert.equal(new URL(page.url()).hash, '#games');
        }
        await page.setViewportSize({ width: 690, height: 320 });
        assert.equal(await page.locator('[data-home-tabs]').evaluate(el => getComputedStyle(el).position), 'static');
        await page.goto(base + '/projects/');
        await page.setViewportSize({ width: 320, height: 700 });
        await page.locator('[data-directory][data-ready]').waitFor();
        const github = page.locator('[data-source-filter]');
        await github.click();
        const visible = page.locator('[data-project-card]:visible');
        assert.ok(await visible.count() > 0);
        const withRepo = visible.filter({ has: page.locator('.pd-actions a[href^="https://github.com/"][data-analytics-event="project_destination_click"]') });
        assert.equal(await withRepo.count(), await visible.count());
      });
    });

  test(engine.name() + ' respects reduced motion, provides direct section jumps and keeps app pages separate',
    { skip: !base }, async () => {
      await onSite(engine, 1440, 'reduce', async page => {
        const first = await slug(page);
        assert.equal(await page.locator('[data-pause]').getAttribute('data-paused'), '');
        await page.locator(slide).focus();
        await page.keyboard.press('ArrowRight');
        assert.notEqual(await slug(page), first);
        assert.ok(await page.locator(slide).evaluate(node => document.activeElement === node));
        await page.keyboard.press('ArrowLeft');
        assert.equal(await slug(page), first);
        const toggle = page.locator('[data-mobile-menu-open]');
        await toggle.evaluate(button => {
          button.click();
          document.querySelector('[data-mobile-menu-close]').click();
          button.click();
        });
        await page.waitForTimeout(100);
        assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
        assert.equal(await page.locator('body').evaluate(b => b.style.overflow), 'hidden');
        await page.keyboard.press('Escape');
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
        for (const mode of ['games', 'tools', 'lifting', 'running', 'youtube']) {
          const link = page.locator('[data-home-link="' + mode + '"]');
          await link.click();
          const id = ['lifting', 'running'].includes(mode) ? 'training' : mode;
          const y = await page.locator('#' + id).evaluate(node => node.getBoundingClientRect().top);
          const bar = await page.locator('[data-home-tabs]').evaluate(node => node.getBoundingClientRect().bottom);
          assert.ok(y >= bar - 1 && y < 240, mode + ' landed at ' + y + ' with shortcuts ending at ' + bar);
          assert.equal(new URL(page.url()).hash, '#' + mode);
          assert.equal(await link.getAttribute('aria-current'), 'location');
          assert.equal(await page.locator('[data-home-panel]:visible').count(), 4);
        }
        await page.goto(base + '/projects/');
        await page.locator('[data-directory][data-ready]').waitFor();
        const cards = page.locator('[data-project-card]:visible');
        const all = await cards.evaluateAll(nodes => nodes.map(n => n.id));
        const github = page.locator('[data-source-filter]');
        await github.click();
        const selected = await cards.evaluateAll(nodes => nodes.map(n => n.id));
        assert.ok(selected.length > 0 && selected.length < all.length);
        assert.deepEqual(selected, all.filter(id => selected.includes(id)));
        assert.equal(await cards.locator('.pd-actions a[href^="https://github.com/"][data-analytics-event="project_destination_click"]').count(), selected.length);
        await github.click();
        assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(n => n.id)), all);
        for (const query of ['nutratrack', 'BJJ buddy', 'open gm']) {
          await page.locator('[data-project-search]').fill(query);
          assert.equal(await cards.count(), 1, query);
          assert.equal(await cards.locator('a.pd-main-link[data-astro-reload]').count(), 1);
        }
        await page.locator('[data-project-search]').press('Escape');
        assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(n => n.id)), all);
      });
    });
}
