import assert from 'node:assert/strict';
import test from 'node:test';

test('homepage listener ignores Astro navigations away from home', async (t) => {
  let root = { dataset: { ready: 'true' }, querySelector: () => ({}) };
  let onLoad;
  const original = globalThis.document;
  t.after(() => {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  });
  globalThis.document = {
    querySelector: () => root,
    addEventListener(name, callback) {
      if (name === 'astro:page-load') onLoad = callback;
    },
  };
  await import('./interactiveHome.js');
  assert.equal(typeof onLoad, 'function');
  root = null;
  assert.doesNotThrow(() => onLoad());
  assert.doesNotThrow(() => onLoad());
});
