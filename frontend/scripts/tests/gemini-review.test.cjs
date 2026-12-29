const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium, webkit } = require('playwright');
const base = process.env.SITE_TEST_URL;

for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  for (const width of [390, 1440]) {
    test(`${engineName} ${width}: theme, filters, newsletter retry, guides, workout export`, { skip: !base }, async () => {
      const browser = await engine.launch();
      try {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        page.setDefaultTimeout(15000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        let kitStatus = 503;
        let kitAttempts = 0;
        await page.route('**/*', route => {
          const url = new URL(route.request().url());
          if (url.hostname === 'app.kit.com') {
            const headers = {
              'access-control-allow-origin': new URL(base).origin,
              'access-control-allow-methods': 'POST, OPTIONS',
              'access-control-allow-headers': 'Content-Type',
            };
            if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
            if (route.request().method() === 'POST') kitAttempts++;
            return route.fulfill({ status: kitStatus, headers, json: kitStatus === 200 ? { success: true } : { error: 'unavailable' } });
          }
          return url.origin === new URL(base).origin ? route.continue() : route.abort();
        });
        await page.addInitScript(() => {
          window.reviewEvents = [];
          window.reviewPageLoads = 0;
          document.addEventListener('astro:page-load', () => window.reviewPageLoads++);
          window.posthog = { __SV: true, init() {}, register() {}, capture: (event, properties) => window.reviewEvents.push({ event, properties }) };
          window.toftAnalytics = { capture: window.posthog.capture };
        });
        const headerReady = () => page.locator('header[data-header-ready]').waitFor({ state: 'attached' });
        await page.goto(`${base}/start-here/`);
        await headerReady();
        await page.getByRole('button', { name: 'Switch to light mode' }).filter({ visible: true }).click();
        assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
        await page.getByRole('link', { name: 'Explore Workout Hub' }).click();
        await page.waitForURL(/\/workout-hub\/?$/);
        await headerReady();
        assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
        assert.equal(await page.locator('html').evaluate(el => el.classList.contains('dark')), false);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
        await page.reload();
        await headerReady();
        assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
        if (process.env.SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/hub-light-${engineName}-${width}.png` });
        await page.getByRole('button', { name: 'Switch to dark mode' }).filter({ visible: true }).click();
        await page.goto(`${base}/videos/?cat=bjj`);
        await page.locator('astro-island[component-url*="VideoGrid"]:not([ssr])').waitFor();
        const grid = page.locator('[data-video-grid]');
        const speediance = grid.getByRole('button', { name: /^Speediance \(/ });
        let loads = await page.evaluate(() => window.reviewPageLoads);
        await speediance.click();
        await page.waitForFunction(before => window.reviewPageLoads > before, loads);
        assert.equal(new URL(page.url()).searchParams.get('cat'), 'speediance');
        loads = await page.evaluate(() => window.reviewPageLoads);
        await page.goBack();
        await page.waitForFunction(before => window.reviewPageLoads > before, loads);
        assert.equal(new URL(page.url()).searchParams.get('cat'), 'bjj');
        await grid.getByRole('button', { name: /^BJJ \(/, pressed: true }).waitFor();
        await page.goto(`${base}/videos/?cat=shorts`);
        await page.locator('astro-island[component-url*="VideoGrid"]:not([ssr])').waitFor();
        await grid.getByRole('button', { name: /^Shorts \([1-9]\d*\)$/, pressed: true }).waitFor();
        await grid.locator('a[data-analytics-event="content_card_click"]').first().waitFor();
        await page.goto(`${base}/projects/`);
        for (const slug of ['wild-rebellion', 'ironvane-chronicle', 'monstrum-world']) assert.ok(await page.locator(`a[href="/projects/${slug}/"]`).count());
        await page.goto(`${base}/`);
        await headerReady();
        await page.getByRole('button', { name: 'Switch to light mode' }).filter({ visible: true }).click();
        const timestamp = page.locator('#youtube .yt-cover .yt-time');
        await timestamp.waitFor();
        assert.match(await timestamp.innerText(), /\d+:\d{2}|LIVE/);
        assert.equal(await timestamp.evaluate(el => getComputedStyle(el).color), 'rgb(255, 255, 255)');
        const form = page.locator('form[data-homepage-newsletter][data-form-location="homepage_newsletter"]');
        const email = form.getByRole('textbox', { name: 'Email address' });
        const subscribe = form.getByRole('button', { name: 'Subscribe', exact: true });
        const success = page.locator('[data-native-newsletter] [data-newsletter-success][role="status"]')
          .filter({ hasText: 'subscription request was received' });
        await email.scrollIntoViewIfNeeded();
        await email.fill('qa@example.invalid');
        await subscribe.click();
        await form.getByRole('alert').filter({ hasText: 'could not confirm' }).waitFor();
        assert.equal(kitAttempts, 1);
        assert.equal(await success.isVisible(), false);
        assert.equal(await email.inputValue(), 'qa@example.invalid');
        kitStatus = 200;
        await subscribe.click();
        await success.waitFor();
        assert.equal(kitAttempts, 2);
        assert.equal(await form.isVisible(), false);
        const events = await page.evaluate(() => window.reviewEvents);
        assert.equal(events.filter(e => e.event === 'newsletter_signup').length, 1);
        assert.ok(!JSON.stringify(events).includes('qa@example.invalid'));
        await page.goto(`${base}/speediance/workouts/`);
        await page.locator('astro-island[component-url*="SpeedianceWorkoutHub"]:not([ssr])').waitFor();
        const downloadPromise = page.waitForEvent('download');
        await page.getByRole('button', { name: 'JSON', exact: true }).first().click();
        const download = await downloadPromise;
        const payload = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
        assert.ok(payload.exercises.length > 0);
        assert.ok(payload.exercises.every(ex => ex.id && ex.sets.length));
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
        assert.deepEqual(errors, []);
      } finally { await browser.close(); }
    });
  }
}
