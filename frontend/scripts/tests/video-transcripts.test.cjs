const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = process.env.SITE_TEST_URL;
const shortId = 'qTgprkmjw4w';
const videoId = '9JA9pjANcPo';
const watchPath = `/video/${videoId}/`;

for (const [name, engine] of Object.entries({ chromium, webkit })) {
  for (const width of [390, 1440]) {
    test(
      `${name} ${width}: transcript seeking, translated navigation, language metadata`,
      { skip: !base },
      async () => {
        const browser = await engine.launch();
        try {
          const page = await browser.newPage({ viewport: { width, height: 900 } });
          page.setDefaultTimeout(15000);
          const errors = [];
          page.on('pageerror', (error) => errors.push(error.message));
          await page.route('**/*', (route) =>
            new URL(route.request().url()).origin === new URL(base).origin
              ? route.continue()
              : route.abort()
          );
          // This Short is now listed on its parent recording. The full recording
          // owns the translated transcript and its original timestamp sequence.
          await page.goto(`${base}/video/${shortId}/`);
          await page.waitForURL(`${base}${watchPath}`);
          const parent = page.locator('#video-player-wrapper [data-youtube-player]');
          const short = page.locator(`.vshorts [data-video-id="${shortId}"]`);
          assert.equal(await short.locator('[data-youtube-facade]').count(), 1);
          const seekTranscript = async () => {
            await page
              .locator('#video-player-wrapper [data-youtube-ready]')
              .waitFor({ state: 'attached' });
            assert.equal(await parent.getAttribute('data-video-id'), videoId);
            await page.locator('#transcript a[data-seconds="41"]').click();
            await page.waitForFunction(() => {
              const src = document.querySelector('#video-player-wrapper iframe')?.src;
              return src && new URL(src).searchParams.get('start') === '41';
            });
            assert.equal(new URL(page.url()).hash, '#t=41s');
            assert.equal(
              new URL(await parent.locator('iframe').getAttribute('src')).pathname,
              `/embed/${videoId}`
            );
            assert.equal(await page.locator('.vshorts iframe').count(), 0);
          };
          await page.locator('a[data-analytics-event="transcript_open"]').click();
          assert.equal(await page.locator('#transcript details').getAttribute('open'), '');
          assert.match(await page.locator('.video-transcript').textContent(), /Blender/);
          await seekTranscript();
          await page.locator('#transcript a[hreflang="de"]').click();
          await page.waitForURL(`${base}/de${watchPath}#transcript`);
          assert.equal(await page.locator('html').getAttribute('lang'), 'de');
          assert.match(await page.locator('#transcript').textContent(), /Maschinell mit MiniMax/);
          const site = 'https://tobyonfitnesstech.com';
          assert.equal(
            await page.locator('link[rel="canonical"]').getAttribute('href'),
            `${site}/de${watchPath}`
          );
          for (const locale of ['en', 'de', 'es', 'pt', 'hi']) {
            const alternate = page.locator(`link[rel="alternate"][hreflang="${locale}"]`);
            assert.equal(await alternate.count(), 1);
            const prefix = locale === 'en' ? '' : `/${locale}`;
            assert.equal(await alternate.getAttribute('href'), `${site}${prefix}${watchPath}`);
          }
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
            true
          );
          await seekTranscript();
          if (process.env.SCREENSHOT_DIR) {
            await page.locator('#transcript').scrollIntoViewIfNeeded();
            await page.screenshot({
              path: `${process.env.SCREENSHOT_DIR}/transcript-${name}-${width}.png`,
            });
          }
          await page.locator('#transcript a[hreflang="en"]').click();
          await page.waitForURL(`${base}${watchPath}#transcript`);
          assert.equal(await page.locator('html').getAttribute('lang'), 'en');
          assert.equal(await page.locator('#transcript details').getAttribute('open'), '');
          await seekTranscript();
          await page.locator('header[data-header-ready]').waitFor({ state: 'attached' });
          await page
            .getByRole('button', {
              name: width < 1280 ? 'Open navigation' : 'Choose language',
              exact: true,
            })
            .filter({ visible: true })
            .click();
          await page
            .getByRole('button', { name: 'Español', exact: true })
            .filter({ visible: true })
            .click();
          await page.waitForURL(`${base}/es${watchPath}`);
          assert.equal(await page.locator('html').getAttribute('lang'), 'es');
          assert.deepEqual(errors, []);
        } finally {
          await browser.close();
        }
      }
    );
  }
}
