import assert from 'node:assert/strict';
import test from 'node:test';
import { watchArchiveImages } from '../../src/scripts/blogArchiveImages.js';

function archiveCard(properties = {}) {
  const image = Object.assign(new EventTarget(), {
    src: '/images/blog/cover.png',
    srcset: '/_variants/images/blog/cover-480.webp 480w',
    sizes: '400px',
    currentSrc: '',
    loading: 'lazy',
    complete: false,
    naturalWidth: 0,
    alt: 'Article title',
    ownerDocument: { createElement: (name) => ({ name }) },
    parentElement: { getAttribute: (name) => (name === 'aria-label' ? 'Título del artículo' : null) },
    getAttribute(name) { return this[name]; },
    removeAttribute(name) { this[name] = ''; },
    replaceWith(node) { this.replacement = node; },
    ...properties,
  });
  const root = { querySelectorAll(selector) {
    assert.equal(selector, '[data-post-card] img');
    return [image];
  } };
  watchArchiveImages(root);
  return { root, image };
}

test('loaded images and pending lazy images retain their responsive attributes', () => {
  for (const options of [{}, { complete: true, naturalWidth: 480, currentSrc: 'cover.webp' }]) {
    const { image } = archiveCard(options);
    assert.ok(image.srcset);
    assert.equal(image.sizes, '400px');
    assert.equal(image.replacement, undefined);
  }
});

test('a variant error selects the unchanged original once, even across Astro page-load events', () => {
  const { root, image } = archiveCard();
  watchArchiveImages(root);
  image.dispatchEvent(new Event('error'));
  assert.equal(image.srcset, '');
  assert.equal(image.sizes, '');
  assert.equal(image.src, '/images/blog/cover.png');
  assert.equal(image.loading, 'lazy');
  assert.equal(image.replacement, undefined);
  image.dispatchEvent(new Event('error'));
  assert.equal(image.replacement.name, 'span');
  assert.equal(image.replacement.textContent, image.alt);
});

test('already failed eager images recover when the script starts', () => {
  const { image } = archiveCard({ loading: 'eager', complete: true, currentSrc: 'cover.webp' });
  assert.equal(image.srcset, '');
  assert.equal(image.src, '/images/blog/cover.png');
  assert.equal(image.loading, 'eager');
  assert.equal(image.replacement, undefined);
});

test('a failed original without any variants keeps the localized link title', () => {
  const { image } = archiveCard({ srcset: '', alt: '' });
  image.dispatchEvent(new Event('error'));
  assert.equal(image.replacement.textContent, 'Título del artículo');
});
