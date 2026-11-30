const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = process.env.SITE_TEST_URL;

for (const [name, engine] of Object.entries({ chromium, webkit })) {
  for (const width of [390, 1440]) {
    test(`${name} ${width}: long video description URLs remain contained and copyable`, { skip: !base }, async () => {
      const browser = await engine.launch();
      try {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        await page.route('**/*', route => new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort());
        await page.goto(`${base}/video/udS5Iu6SXWM/`);
        await page.locator('.video-description').waitFor();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
        const retained = await page.locator('.video-description').innerText();
        assert.match(retained, /https:\/\/www\.reddit\.com/);
        await page.locator('.video-description').evaluate(node => {
          node.textContent += '\nhttps://example.test/' + 'x'.repeat(500);
        });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
        const description = page.locator('.video-description');
        assert.equal(await description.evaluate(node => getComputedStyle(node).overflowWrap), 'anywhere');
        assert.equal(await description.evaluate(node => getComputedStyle(node).textOverflow), 'clip');
        assert.ok((await description.innerText()).includes('x'.repeat(500)));
      } finally { await browser.close(); }
    });
  }
}
