import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const read = path => readFileSync(new URL(`../../src/${path}`, import.meta.url), 'utf8').replace(/^import[^\n]+\n/gm, '').replace(/^export /gm, '');
const source = read('lib/kit.js') + read('scripts/openGmBeta.js');
const answer = status => ({ ok: true, json: async () => ({ status }) });

async function send({ newsletter, reply = () => answer('success') }) {
  const parts = {}, posts = [], events = [], listeners = {};
  const part = name => (parts[name] ??= { hidden: true, disabled: false });
  class Form {
    elements = { namedItem: name => (name === 'newsletter' ? { checked: newsletter } : { value: ' private@example.com ' }) };
    hidden = false;
    matches() { return true; }
    reportValidity() { return true; }
    reset() {}
    setAttribute() {}
    querySelector(selector) { return selector.includes(':checked') ? { value: 'android', dataset: { form: '222' } } : part(selector); }
    closest() { return { querySelector: part }; }
  }
  const form = new Form();
  vm.runInNewContext(source, {
    document: { addEventListener: (name, fn) => { listeners[name] = fn; } },
    captureEvent: (name, props) => events.push([name, props]),
    HTMLFormElement: Form, AbortController, setTimeout, clearTimeout,
    fetch: async (url, options) => {
      const id = url.match(/forms\/(\d+)\//)[1];
      posts.push(id);
      assert.deepEqual(JSON.parse(options.body), { email_address: 'private@example.com' });
      return reply(id);
    },
  });
  await listeners.submit({ target: form, preventDefault() {} });
  assert.doesNotMatch(JSON.stringify(events), /private@/);
  return { form, posts, events, shown: name => !part(`[data-beta-${name}]`).hidden, error: !part('[role="alert"]').hidden };
}

test('only people who tick the box join the newsletter', async () => {
  const without = await send({ newsletter: false });
  assert.deepEqual(without.posts, ['222']);
  assert.ok(without.shown('success') && !without.shown('newsletter') && !without.shown('newsletter-failed'));
  const both = await send({ newsletter: true });
  assert.deepEqual(both.posts, ['222', '9108201']);
  assert.ok(both.shown('success') && both.shown('newsletter') && !both.shown('newsletter-failed'));
});
test('a newsletter failure keeps the beta request and says so', async () => {
  const f = await send({ newsletter: true, reply: id => answer(id === '222' ? 'success' : 'failed') });
  assert.ok(f.shown('success') && f.shown('newsletter-failed') && !f.shown('newsletter'));
});
test('a refused beta request is never thanked', async () => {
  const f = await send({ newsletter: true, reply: () => answer('failed') });
  assert.deepEqual(f.posts, ['222']);
  assert.ok(f.error && !f.shown('success') && !f.form.hidden);
});

test('every published invitation leads to the right store', () => {
  const { join, iphone, android } = JSON.parse(read('data/openGmBeta.json'));
  assert.match(iphone, /^\d+$/);
  assert.match(android, /^\d+$/);
  assert.notEqual(iphone, android);
  assert.match(join.iphone, /^(?:https:\/\/testflight\.apple\.com\/join\/[a-zA-Z0-9]{8})?$/);
  assert.ok(['', 'https://play.google.com/apps/testing/com.opengm.voice'].includes(join.android));
  const guide = read('components/projects/OpenGmApps.astro');
  assert.match(guide, /!phone\.url && phone\.form/);
  assert.match(guide, /id="machine-setup"/);
  assert.match(guide, /OpenGM-Helper-1\.0\.0-32\.apk/);
  assert.match(guide, /64eb7dc33878a1ff52051531e1d74b84218d4dba24e248faffc2c817a6a0a90d/);
  assert.match(guide, /Do not install it on your phone/);
  assert.doesNotMatch(guide, /You need a Mac or Windows PC/);
});

test('machine setup is independent of an optional shared Hub', () => {
  const guide = read('components/projects/OpenGmApps.astro');
  const setup = guide.split('id="machine-setup"')[1].split('</section>')[0];
  assert.match(setup, /Pair an installed Helper/);
  assert.match(setup, /Enter pairing details/);
  assert.match(setup, /Choose Helper APK/);
  assert.doesNotMatch(setup, /desktop|computer|API token|build (?:13|17)\b/i);
  assert.match(guide, /Dashboard → Hub settings/);
  assert.match(guide, /Connect → Shared Hub options/);
  assert.match(guide, /Connect → Set up an M5 Stick/);
  assert.match(guide, /USB host support/);
  const policy = read('data/openGmPrivacy.md');
  assert.match(policy, /StickS3 listening/);
  assert.match(policy, /Forget shared Hub/);
  assert.match(policy, /Remove shared Hub/);
});
