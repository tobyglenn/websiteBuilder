import assert from 'node:assert/strict';
import test from 'node:test';
import { selectHomeVideo } from '../../src/lib/homeVideoRotation.mjs';

const videos = ['gym', 'running', 'nutrition'].map(id => ({ id, published: '2026-12-27' }));
const day = offset => Date.UTC(2026, 11, 27 + offset, 10);

test('the featured video changes even without a visit history', () => {
  const picks = [0, 1, 2, 3].map(i => selectHomeVideo(videos, null, day(i)).id);
  assert.deepEqual(picks, ['gym', 'running', 'nutrition', 'gym']);
  assert.equal(selectHomeVideo(videos, 'retired', day(2)), videos[2]);
  assert.equal(selectHomeVideo([], null), null);
  assert.equal(selectHomeVideo([{ id: 'only' }], null).id, 'only');
});

test('return visits advance from the last video without repeating at the day boundary', () => {
  assert.equal(selectHomeVideo(videos, 'gym', day(0)), videos[1]);
  assert.equal(selectHomeVideo(videos, 'running', day(1)), videos[2]);
  assert.equal(selectHomeVideo(videos, 'nutrition', day(9)), videos[0]);
});
