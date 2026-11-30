import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { installViewTransitionGuard } from './viewTransitionGuard.js';

const flush = () => new Promise(resolve => setImmediate(resolve));

test('does not install without native transitions and installs only once', () => {
  assert.equal(installViewTransitionGuard({}), false);
  const document = { startViewTransition() {} };
  assert.equal(installViewTransitionGuard(document), true);
  const wrapped = document.startViewTransition;
  assert.equal(installViewTransitionGuard(document), false);
  assert.equal(document.startViewTransition, wrapped);
});

test('preserves native receiver, arguments, return identity and successful transitions', async () => {
  const transition = { ready: Promise.resolve(), updateCallbackDone: Promise.resolve(), finished: Promise.resolve() };
  let receiver, argumentsSeen;
  const calls = [];
  const document = { startViewTransition(...args) { receiver = this; argumentsSeen = args; return transition; } };
  installViewTransitionGuard(document, (...args) => calls.push(args));
  const callback = () => {};
  assert.equal(document.startViewTransition(callback), transition);
  assert.equal(receiver, document);
  assert.deepEqual(argumentsSeen, [callback]);
  await flush();
  assert.deepEqual(calls, []);
});

test('observes viewport animation cancellation without changing the original rejected promise', async () => {
  const error = new DOMException('Transition was aborted because of invalid state. Viewport size changed', 'InvalidStateError');
  const transition = { ready: Promise.reject(error), updateCallbackDone: Promise.resolve(), finished: Promise.resolve() };
  const document = { startViewTransition() { return transition; } };
  const calls = [];
  installViewTransitionGuard(document, (...args) => calls.push(args));
  const result = document.startViewTransition();
  await assert.rejects(result.ready, candidate => candidate === error);
  await flush();
  assert.deepEqual(calls, [['view_transition_animation_cancelled', {
    reason: 'viewport_resize', guard_version: '20261130-ready-v1',
    dom_update: 'fulfilled', transition_finished: 'fulfilled',
  }]]);
});

test('reports a failed DOM update separately instead of claiming a successful cancellation', async () => {
  const failure = new Error('DOM update failed');
  const transition = {
    ready: Promise.reject(new DOMException('Viewport size changed', 'InvalidStateError')),
    updateCallbackDone: Promise.reject(failure), finished: Promise.reject(failure),
  };
  const document = { startViewTransition() { return transition; } };
  const calls = [];
  installViewTransitionGuard(document, (...args) => calls.push(args));
  const result = document.startViewTransition();
  await assert.rejects(result.updateCallbackDone, candidate => candidate === failure);
  await assert.rejects(result.finished, candidate => candidate === failure);
  await flush();
  assert.equal(calls[0][1].dom_update, 'rejected');
  assert.equal(calls[0][1].transition_finished, 'rejected');
});

test('unrecognized ready rejections retain the original error as unhandled', () => {
  for (const [name, message] of [['TypeError', 'unexpected failure'], ['InvalidStateError', 'another invalid state']]) {
    const source = `
      import { installViewTransitionGuard } from ${JSON.stringify(new URL('./viewTransitionGuard.js', import.meta.url).href)};
      const error = Object.assign(new Error(${JSON.stringify(message)}), { name: ${JSON.stringify(name)} });
      process.once('unhandledRejection', reason => { console.log(reason === error); process.exit(reason === error ? 0 : 1); });
      const document = { startViewTransition() { return { ready: Promise.reject(error) }; } };
      installViewTransitionGuard(document);
      document.startViewTransition();
      setTimeout(() => process.exit(2), 1000);
    `;
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', source], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.trim(), 'true');
  }
});
