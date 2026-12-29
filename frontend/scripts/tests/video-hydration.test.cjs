const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = process.env.SITE_TEST_URL;

for (const [name, engine] of Object.entries({ chromium, webkit })) {
  for (const width of [390, 1440]) {
    test(
      `${name} ${width}: watch pages expose a player before interaction and preserve seeking`,
      { skip: !base },
      async () => {
        const browser = await engine.launch();
        try {
          const page = await browser.newPage({ viewport: { width, height: 900 } });
          const errors = [];
          page.on('pageerror', (error) => errors.push(error.message));
          await page.route('**/*', (route) =>
            new URL(route.request().url()).origin === new URL(base).origin
              ? route.continue()
              : route.abort()
          );
          for (const [locale, videoId] of [
            ['', '7SbAqizIdzM'],
            ['/de', '9JA9pjANcPo'],
          ]) {
            const response = await page.goto(`${base}${locale}/video/${videoId}/`);
            assert.equal(response.status(), 200);
            const html = await response.text();
            const serverSrc = await page.evaluate(
              (html) =>
                new DOMParser()
                  .parseFromString(html, 'text/html')
                  .querySelector('[data-video-location="video_detail"] iframe')
                  ?.getAttribute('src'),
              html
            );
            assert.ok(serverSrc);
            assert.equal(
              new URL(serverSrc).searchParams.get('origin'),
              'https://tobyonfitnesstech.com'
            );
            const primary = page.locator(
              '[data-video-location="video_detail"][data-youtube-player]'
            );
            const frame = primary.locator('iframe');
            assert.equal(await primary.count(), 1);
            assert.equal(new URL(serverSrc).pathname, `/embed/${videoId}`);
            assert.equal(await primary.locator('[data-youtube-facade]').count(), 0);
            assert.equal(await frame.getAttribute('data-analytics-embed-mode'), 'embedded');
            if (!locale) {
              const translationHold = await page.evaluate(
                (html) =>
                  new DOMParser()
                    .parseFromString(html, 'text/html')
                    .querySelector('astro-island[component-url*="NewsletterSignup"] [translate]')
                    ?.getAttribute('translate'),
                html
              );
              assert.equal(translationHold, 'no');
            }
            await page
              .locator('[data-video-location="video_detail"][data-youtube-ready]')
              .waitFor({ state: 'attached' });
            // Shorts share the same player module. They should stay dormant until selected.
            const shorts = page.locator('.vshorts [data-youtube-player]');
            const count = await shorts.count();
            assert.ok(count > 0);
            assert.equal(await shorts.locator('iframe').count(), 0);
            assert.equal(await shorts.locator('button[data-youtube-facade]').count(), count);
            const firstShort = shorts.first();
            const shortId = await firstShort.getAttribute('data-video-id');
            const directLink = page.locator('.vshorts li a').first();
            assert.equal(
              await directLink.getAttribute('href'),
              `https://www.youtube.com/shorts/${shortId}`
            );
            assert.equal(await directLink.getAttribute('target'), '_blank');
            await firstShort.locator('button[data-youtube-facade]').click();
            const shortFrame = firstShort.locator('iframe');
            const shortSrc = await shortFrame.getAttribute('src');
            assert.equal(new URL(shortSrc).pathname, `/embed/${shortId}`);
            assert.equal(
              await shortFrame.getAttribute('data-analytics-embed-mode'),
              'click_to_play'
            );
            assert.equal(await shorts.locator('iframe').count(), 1);
            assert.equal(await shorts.locator('button[data-youtube-facade]').count(), count - 1);
            assert.equal(await frame.getAttribute('src'), serverSrc);
            await page.evaluate(() => {
              location.hash = 't=30s';
            });
            await page.waitForFunction(
              () =>
                document
                  .querySelector('[data-video-location="video_detail"] iframe')
                  ?.getAttribute('data-analytics-start-time') === '30'
            );
            const seekSrc = new URL(await frame.getAttribute('src'));
            assert.equal(seekSrc.searchParams.get('origin'), 'https://tobyonfitnesstech.com');
            assert.equal(seekSrc.searchParams.get('start'), '30');
            assert.equal(seekSrc.pathname, `/embed/${videoId}`);
            assert.equal(await shortFrame.getAttribute('src'), shortSrc);
            assert.equal(await frame.getAttribute('data-analytics-embed-mode'), 'embedded');
            if (!locale) {
              const newsletterInput = page.locator(
                'astro-island[component-url*="NewsletterSignup"] input[type=email]'
              );
              await newsletterInput.scrollIntoViewIfNeeded();
              await page
                .locator('astro-island[component-url*="NewsletterSignup"]:not([ssr])')
                .waitFor({ state: 'attached' });
              assert.equal(await newsletterInput.isEditable(), true);
              await page.waitForFunction(
                () =>
                  document
                    .querySelector('astro-island[component-url*="NewsletterSignup"] [translate]')
                    ?.getAttribute('translate') === 'yes'
              );
            }
            // A shared timestamp must also work on a cold page load, without
            // autoplaying the recording or loading any related Short.
            await page.reload();
            await page
              .locator('[data-video-location="video_detail"][data-youtube-ready]')
              .waitFor({ state: 'attached' });
            const deepLink = new URL(await frame.getAttribute('src'));
            assert.equal(deepLink.pathname, `/embed/${videoId}`);
            assert.equal(deepLink.searchParams.get('start'), '30');
            assert.equal(deepLink.searchParams.get('autoplay'), '0');
            assert.equal(await shorts.locator('iframe').count(), 0);
            assert.deepEqual(errors, []);
            assert.equal(
              await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
              true
            );
          }
          // The cover and primary action open the local watch page. The source link
          // still offers YouTube, with no iframe loaded on the homepage.
          {
            const response = await page.goto(`${base}/`);
            assert.equal(response.status(), 200);
            const html = await response.text();
            const preview = await page.evaluate((html) => {
              const doc = new DOMParser().parseFromString(html, 'text/html');
              return {
                frames: doc.querySelectorAll('#youtube iframe').length,
                cards: doc.querySelectorAll('#home-video-results a').length,
                link: doc.querySelector('.yt-cta').getAttribute('href'),
                source: doc.querySelector('.yt-source').getAttribute('href'),
                pressed: Array.from(
                  doc.querySelectorAll('.yt-formats [aria-pressed="true"]'),
                  (b) => b.dataset.filter
                ),
                fullCards: Array.from(doc.querySelectorAll('#home-video-results .yt-meta')).filter(
                  (meta) => meta.textContent.startsWith(doc.querySelector('#youtube').dataset.full)
                ).length,
              };
            }, html);
            assert.equal(preview.frames, 0);
            assert.equal(preview.cards, 4);
            assert.deepEqual(preview.pressed, ['full']);
            assert.equal(preview.fullCards, preview.cards);
            await page.locator('#youtube[data-ready]').waitFor();
            const cover = page.locator('.yt-cover');
            const id = await cover.getAttribute('data-analytics-content-slug');
            assert.equal(preview.link, `/video/${id}/`);
            for (const link of [cover, page.locator('.yt-cta')]) {
              assert.equal(await link.getAttribute('href'), preview.link);
              assert.equal(await link.getAttribute('target'), null);
            }

            // Loading two more batches should still expose twelve playable full videos.
            for (const size of [8, 12]) {
              await page.locator('#youtube .yt-more').click();
              await page.locator(`#home-video-results a:nth-child(${size})`).waitFor();
            }
            const cards = page.locator('#home-video-results a');
            assert.equal(await cards.count(), 12);
            assert.ok(
              await cards.evaluateAll((links) =>
                links.every(
                  (link) =>
                    link.getAttribute('href') === `/video/${link.dataset.analyticsContentSlug}/` &&
                    link
                      .querySelector('.yt-meta')
                      .textContent.startsWith(document.querySelector('#youtube').dataset.full)
                )
              )
            );
            const source = page.locator('.yt-source');
            assert.equal(preview.source, `https://www.youtube.com/watch?v=${id}`);
            assert.equal(await source.getAttribute('href'), preview.source);
            assert.equal(await source.getAttribute('target'), '_blank');
            assert.equal(await page.locator('#youtube iframe').count(), 0);
          }
          assert.deepEqual(errors, []);
        } finally {
          await browser.close();
        }
      }
    );
  }
}
