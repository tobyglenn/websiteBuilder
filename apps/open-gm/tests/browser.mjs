import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { ORIGIN } from '../worker/api.ts';
import { fixture, SECRET, USER } from './fixtures.mjs';

const qa = fileURLToPath(new URL('../qa/browser/', import.meta.url));
await mkdir(qa, { recursive: true });
const site = ORIGIN + '/open-gm/';
const receipt = [];
const workers = process.env.BROWSERS === 'chrome' ? [chromium] : process.env.BROWSERS === 'webkit' ? [webkit] : [chromium, webkit];
for (const engine of workers) {
  const browser = await engine.launch({ headless: true, ...(engine === chromium && process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}) });
  try {
    for (const [size, width, height] of [
      ['desktop', 1440, 980],
      ['tablet', 768, 1024],
      ['phone', 390, 844],
      ['narrow', 320, 730],
    ]) {
      const name = engine.name() + '-' + size;
      const ctx = await browser.newContext({
        viewport: { width, height }, hasTouch: width < 600, reducedMotion: 'reduce', locale: 'en-US',
        isMobile: width < 600, timezoneId: Intl.DateTimeFormat().resolvedOptions().timeZone,
        acceptDownloads: true, serviceWorkers: 'block',
      });
      const f = fixture({ paginate: true }), blocked = [], requests = [], errors = [], issues = [];
      const shots = [], views = []; let stage = 'init';
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      let checkConsole = true, staticMirror = false;
      const mirrorRequests = [];
      const preview = 'https://preview.invalid';
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', msg => {
        if (checkConsole && msg.type() === 'error' && !/Failed to load resource/.test(msg.text()))
          errors.push(stage + ' ' + msg.text().slice(0, 240));
      });
      page.on('dialog', dialog => dialog.accept());
      // Intercept everything. Real browser requests exercise the real Worker
      // entry, with only the network transport replaced by synthetic fixtures.
      await ctx.route('**/*', async route => {
        const source = route.request();
        const url = new URL(source.url());
        if ((url.origin === preview || staticMirror) && url.pathname.startsWith('/open-gm/')) {
          const request = { path: url.pathname, method: source.method() };
          mirrorRequests.push(request);
          if (source.method() !== 'GET' || url.pathname.includes('/api/')) {
            return route.fulfill({ status: source.method() === 'HEAD' ? 204 : 404, headers: {}, body: '' });
          }
          const res = await f.run(new Request(ORIGIN + url.pathname));
          return route.fulfill({ status: res.status, headers: { 'Content-Type': res.headers.get('Content-Type') },
            body: Buffer.from(await res.arrayBuffer()) });
        }
        if (url.origin !== ORIGIN || !url.pathname.startsWith('/open-gm/')) {
          blocked.push(url.origin + url.pathname);
          return route.abort();
        }
        const headers = new Headers(await source.allHeaders());
        headers.set('CF-Connecting-IP', '192.0.2.100');
        const request = new Request(source.url(), {
          method: source.method(), headers, body: source.postDataBuffer() || undefined,
        });
        const result = await f.run(request);
        requests.push({ path: url.pathname, method: source.method(), origin: headers.get('Origin'), status: result.status });
        await route.fulfill({ status: result.status, headers: Object.fromEntries(result.headers), body: Buffer.from(await result.arrayBuffer()) });
      });
      const button = label => page.getByRole('button', { name: label, exact: true });
      const click = label => button(label).click();
      const heading = title => page.getByRole('heading', { name: title, exact: true }).first().waitFor();
      const screenshot = async (tag, audit = true) => {
        await page.evaluate(() => document.fonts.ready);
        stage = tag + '-before';
        const overflow = await page.evaluate(() => ({
          page: document.documentElement.scrollWidth - innerWidth,
          elements: [...document.querySelectorAll('button,input,textarea,select,dialog[open],.week-strip,.plan-layout,.exercise')]
            .filter(e => e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)
            .map(e => (e.className || e.tagName) + ':' + e.textContent.slice(0, 55)),
        }));
        if (overflow.page > 1 || overflow.elements.length) issues.push({ tag, overflow });
        const file = name + '-' + tag + '.png';
        stage = tag + '-during';
        // The WebKit screenshot helper injects an inline stylesheet that our
        // CSP correctly rejects. Keep its console clean for real app errors
        // and capture visual evidence on Chromium only.
        views.push(tag);
        if (engine === chromium) {
          await page.screenshot({ caret: 'initial', path: qa + file, fullPage: true, timeout: 30000 });
          shots.push(file);
          if (width < 600) {
            const viewport = name + '-' + tag + '-viewport.png';
            await page.screenshot({ caret: 'initial', path: qa + viewport, timeout: 30000 });
            shots.push(viewport);
          }
        }
        stage = tag + '-after';
        if (audit && engine === chromium && width !== 320) {
          checkConsole = false;
          try {
            const scan = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
            if (scan.violations.length) issues.push({ tag, violations: scan.violations.map(v => ({
              rule: v.id, targets: v.nodes.map(n => n.target.join(' ')).slice(0, 6), detail: v.nodes[0]?.failureSummary,
            })) });
          } finally { checkConsole = true; }
        }
      };
      try {
        await page.goto(site + '?from=projects');
        await heading('Sign in to Open GM');
        assert.equal(f.requests.length, 0);
        await screenshot('login');
        await click('How we handle your sign-in');
        await heading('Privacy & sign-in');
        await page.keyboard.press('Escape');
        await click('Explore sample workouts');
        await heading('This week');
        await page.locator('.week-strip').waitFor();
        await screenshot('sample');
        await click('Library');
        await click('Programs');
        await page.locator('.catalog .session', { hasText: 'Two weeks of strength' }).click();
        await heading('Program schedule');
        await page.locator('.program-day button').first().click();
        await heading('Exercises');
        await click('Back to program');
        await page.keyboard.press('Escape');
        await click('Exit sample');
        await click('Build a workout without signing in');
        await heading('Workout plan');
        await click('Browse exercises');
        await heading('Library');
        await page.getByRole('searchbox').fill('squat');
        await click('Add Goblet squat to plan');
        await click('Edit plan (1)');
        await page.getByLabel('Workout name').fill('Strength & control');
        await page.getByLabel('Set 1 load').fill('25');
        await click('Repeat first set');
        await click('Add set');
        assert.equal(await page.getByLabel('Set 4 load').inputValue(), '25');
        await click('Remove set 4');
        assert.equal(await page.getByLabel('Workout name').inputValue(), 'Strength & control');
        await screenshot('planner');
        const [file] = await Promise.all([page.waitForEvent('download'), click('Download plan')]);
        const data = await readFile(await file.path());
        assert.equal(JSON.parse(data).plan.moves[0].sets[1].load, 25);
        await click('New plan');
        await page.locator('input[type=file]').setInputFiles({ name: 'test.json', mimeType: 'application/json', buffer: data });

        await page.waitForFunction(() => document.querySelector('.move-head input')?.value === 'Goblet squat');
        const [ics] = await Promise.all([page.waitForEvent('download'), click('Export to calendar')]);
        assert.match(await readFile(await ics.path(), 'utf8'), /SUMMARY:Strength & control/);
        await click('Exit planner');
        assert.equal(f.requests.length, 0, 'Guest and sample sessions must not contact Speediance');
        await heading('Sign in to Open GM');
        await page.getByLabel('Email').fill(USER);
        await page.locator('#access-password').fill('incorrect');
        await click('Sign in');
        await page.getByRole('alert').filter({ hasText: 'Check your email' }).waitFor();
        assert.equal(await page.locator('#access-password').inputValue(), '');
        await page.locator('#access-password').fill(SECRET);
        await page.getByLabel('Account region').selectOption('EU');
        await page.getByLabel('Weight unit').selectOption('kg');
        await click('Sign in');
        await heading('This week');
        await page.locator('.week-strip').waitFor();
        await screenshot('account');
        await page.getByRole('navigation').getByRole('button', { name: 'History' }).click();
        await heading('Training history');
        await click('90 days');
        await page.getByRole('searchbox').fill('Upper');
        const [csv] = await Promise.all([page.waitForEvent('download'), click('Export CSV')]);
        const content = await readFile(await csv.path(), 'utf8');
        assert.match(content, /Upper body strength/);
        assert.equal(content.includes('Pull day'), false);
        await page.locator('.history-list .session').first().click();
        await heading('Vita Pull');
        await screenshot('detail');
        await click('Use as a new plan');
        await heading('Workout plan');
        await click('Progress');
        await heading('Training progress');
        await click('Time');
        await click('Compare recent sets');
        await page.getByText('8 of 8 sessions checked').waitFor();
        await screenshot('progress');
        await click('Calendar');
        await page.getByText('Evening mobility').waitFor();
        await screenshot('calendar');
        await click('Next month');
        await click('Today');
        await page.getByText('Evening mobility').waitFor();
        await click('Library');
        await page.locator('.templates .session').click();
        await click('Copy to plan');
        await heading('Workout plan');
        assert.equal(await page.getByLabel('Workout name').inputValue(), 'Leg training');
        await click('Browse exercises');
        await click('Add Barbell squat to plan');
        await screenshot('library');
        await click('Courses');
        await page.locator('.catalog .session', { hasText: 'Core reset' }).waitFor();
        assert.equal(await page.locator('.catalog .session').count(), 4);
        await click('Favorites only');
        assert.equal(await page.locator('.catalog .session').count(), 1);
        await click('Clear filters');
        await page.getByLabel('Category', { exact: true }).selectOption({ label: 'Mobility' });
        await page.getByLabel('Difficulty', { exact: true }).selectOption({ label: 'Beginner' });
        await page.getByRole('searchbox').fill('core');
        assert.equal(await page.locator('.catalog .session').count(), 1);
        await click('Clear filters');
        await click('Load more courses');
        await page.getByRole('alert').filter({ hasText: 'Speediance could not complete' }).waitFor();
        assert.equal(await page.locator('.catalog .session').count(), 4);
        await click('Retry');
        await page.locator('.catalog .session', { hasText: 'Ladder intervals' }).waitFor();
        assert.equal(await page.locator('.catalog .session').count(), 5);
        assert.ok(await page.locator('.catalog .session', { hasText: 'Retired ride' }).isDisabled());
        await screenshot('courses');
        await page.locator('.catalog .session', { hasText: 'Press & pull' }).click();
        await heading('Exercises');
        await page.getByText('Check access to this exercise in the Speediance app.').waitFor();
        assert.equal(await page.getByText('private-user').count(), 0);
        await screenshot('course-detail');
        await click('Close details');
        await page.locator('.catalog .session', { hasText: 'Coach’s choice' }).click();
        await page.getByRole('alert').filter({ hasText: 'Open the Speediance app' }).waitFor();
        await click('Close details');
        await click('Programs');
        await page.locator('.catalog .session', { hasText: 'Start strong' }).click();
        await heading('Program schedule');
        await page.locator('summary', { hasText: 'Week 2' }).click();
        await page.getByLabel('Program start').fill('2027-01-01');
        await screenshot('program');
        const [schedule] = await Promise.all([page.waitForEvent('download'), click('Download calendar')]);
        const events = await readFile(await schedule.path(), 'utf8');
        assert.equal((events.match(/BEGIN:VEVENT/g) || []).length, 4);
        assert.match(events, /DTSTART;VALUE=DATE:20270111/);
        await page.locator('.program-day button').first().click();
        await heading('Exercises');
        await page.getByText('2 × 30 sec · Core').waitFor();
        await click('Back to program');
        await heading('Program schedule');
        await click('Close details');
        await click('My workouts');
        await page.locator('.templates .session').waitFor();
        assert.equal(f.requests.filter(r => r.path.endsWith('/appPage')).length, 3, 'A completed result cannot be reused across views');
        await click('Edit plan (2)');
        await heading('Workout plan');
        assert.equal(await page.locator('.plan-move').count(), 2);
        staticMirror = true;
        await click('History');
        await page.getByRole('alert').filter({ hasText: 'connection is offline' }).waitFor();
        assert.deepEqual(mirrorRequests.map(r => r.method), ['HEAD']);
        staticMirror = false;
        await click('Sign out');
        await heading('Sign in to Open GM');
        assert.equal(await page.getByLabel('Email').inputValue(), '');
        assert.equal(await page.locator('#access-password').inputValue(), '');
        const memory = await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]);
        assert.deepEqual(memory, [0, 0, '']);
        staticMirror = true;
        await page.getByLabel('Email').fill(USER);
        await page.locator('#access-password').fill(SECRET);
        await click('Sign in');
        await page.getByRole('alert').filter({ hasText: 'connection is offline' }).waitFor();
        assert.deepEqual(mirrorRequests.map(r => r.method), ['HEAD','HEAD']);
        await page.reload();
        await heading('Account access is offline');
        assert.equal(await page.locator('input[type=password]').count(), 0);
        assert.equal(mirrorRequests.some(r => r.method === 'POST'), false);
        const last = mirrorRequests.length;
        await page.goto(preview + '/open-gm/');
        await heading('Account access is offline');
        assert.equal(await page.locator('input[type=password]').count(), 0);
        assert.equal(mirrorRequests.slice(last).some(r => r.path.includes('/api/')), false);
        staticMirror = false;
        f.env.OPEN_GM_SESSION_KEY = '';
        await page.goto(site);
        await page.reload();
        await heading('Account access is offline');
        assert.equal(await page.locator('input[type=password]').count(), 0);
        await screenshot('offline', false);
        await click('Explore sample workouts');
        await heading('This week');
        assert.ok(f.requests.some(r => r.host === 'euapi.speediance.com'));
        assert.equal(f.requests.some(r => r.method !== 'GET' && !r.path.startsWith('/api/app/v2/login/')), false);
        assert.deepEqual(blocked, []);
        assert.deepEqual(errors, []);
        const row = { name, browser: browser.version(), views, shots, issues, requests, mirrorRequests, calls: f.requests.length };
        receipt.push(row);
        console.log(name, views.length, 'views,', issues.length, 'issues');
        await writeFile(qa + 'results.json', JSON.stringify(receipt, null, 2));
      } catch (error) {
        console.error(name, { blocked, errors, issues, requests: requests.slice(-8) });
        console.error(error); await page.screenshot({ caret: 'initial', path: qa + name + "-failure.png", fullPage: true, timeout: 15000 }).catch(() => {});
        throw error;
      } finally { await ctx.close(); }
    }
  } finally { await browser.close(); }
}
assert.deepEqual(receipt.flatMap(r => r.issues), []);
console.log('Browser checks passed with no external account or device requests.');
