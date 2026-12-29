import { navigate } from 'astro:transitions/client';
import { captureEvent } from '../lib/analytics.js';
import { normalizeBlogCategory } from '../lib/blogEditorial.mjs';

function mountBlogFilter() {
  const root = document.querySelector('[data-blog-index]');
  const input = document.querySelector('[data-blog-search]');
  const clear = document.querySelector('[data-blog-clear]');
  if (!root || root.hasAttribute('data-blog-ready') || !input || !clear) return;

  const controller = new AbortController();
  const { signal } = controller;
  const path = location.pathname;
  const locale = document.documentElement.lang || 'en';
  const empty = root.querySelector('[data-no-results]');
  const groups = root.querySelectorAll('[data-blog-group]');
  const buttons = [...document.querySelectorAll('[data-cat-btn]')];
  const frame = document.querySelector('[data-topic-frame]');
  const topics = frame?.querySelector('#category-filters');
  const categories = new Set(buttons.map(button => button.dataset.catBtn));
  const hasCopies = root.querySelector('[data-lead-copy]');
  const cards = [...root.querySelectorAll('[data-post-card]')].map(card => ({
    card,
    lead: hasCopies && card.closest('[data-lead-section]'),
    copy: card.hasAttribute('data-lead-copy'),
    text: card.dataset.search || [card.dataset.title, card.dataset.excerpt, card.dataset.tags].join(' '),
  }));
  let category = 'All';

  function revealTopic() {
    if (!topics) return;
    const selected = buttons.find(button => button.dataset.catBtn === category);
    if (!selected) return;
    const rail = topics.getBoundingClientRect();
    const button = selected.getBoundingClientRect();
    if (button.left < rail.left || button.right > rail.right) {
      // A deep link may land on a topic beyond the first phone screen.
      // Move only this row, preserving the reader's vertical position.
      topics.scrollLeft += button.left + button.width / 2 - rail.left - rail.width / 2;
    }
  }
  if (topics) {
    const [back, next] = frame.querySelectorAll('[data-topic-step]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    function updateSteps() {
      back.disabled = topics.scrollLeft < 2;
      next.disabled = topics.scrollLeft + topics.clientWidth >= topics.scrollWidth - 2;
    }
    for (const step of [back, next]) {
      step.addEventListener('click', () => {
        topics.scrollBy({
          left: Math.max(100, topics.clientWidth * .8) * Number(step.dataset.topicStep),
          behavior: reduced.matches ? 'instant' : 'smooth',
        });
      }, { signal });
    }
    const size = new ResizeObserver(() => {
      frame.toggleAttribute('data-overflow', topics.scrollWidth > frame.clientWidth + 1);
      revealTopic();
      updateSteps();
    });
    size.observe(frame);
    for (const button of buttons) size.observe(button);
    topics.addEventListener('scroll', updateSteps, { passive: true, signal });
    signal.addEventListener('abort', () => size.disconnect(), { once: true });
  }

  function render() {
    const query = input.value.trim().toLocaleLowerCase(locale);
    const filtering = category !== 'All' || Boolean(query);
    let visible = 0;
    for (const { card, lead, copy, text } of cards) {
      // English has a second copy of each lead story for the filtered grid.
      card.hidden = Boolean(filtering ? lead : copy) ||
        (category !== 'All' && card.dataset.category !== category) ||
        (query !== '' && !text.includes(query));
      if (!card.hidden) visible++;
    }
    for (const group of groups) group.hidden = !group.querySelector('[data-post-card]:not([hidden])');
    for (const button of buttons) {
      const selected = button.dataset.catBtn === category;
      button.setAttribute('aria-pressed', String(selected));
    }
    clear.hidden = !input.value;
    empty.hidden = visible > 0 || cards.length === 0;
  }

  function categoryKey(value) {
    if (!value) return;
    const name = value.trim().toLocaleLowerCase(locale);
    const match = buttons.find(button => [button.dataset.catBtn, button.textContent.trim()]
      .some(label => label.toLocaleLowerCase(locale) === name));
    if (match) return match.dataset.catBtn;
    // Keep old category aliases. The editorial default for unknown posts isn't a URL alias.
    const alias = normalizeBlogCategory(value);
    if (alias !== 'Field Reports' && categories.has(alias)) return alias;
  }

  function restore() {
    if (location.pathname !== path) return;
    const url = new URL(location.href);
    let fragment;
    try {
      fragment = decodeURIComponent(url.hash.slice(1));
    } catch {
      // Malformed fragments must not disable the controls or hide the archive.
    }
    category = categoryKey(fragment) || categoryKey(url.searchParams.get('category')) || 'All';
    input.value = url.searchParams.get('q') || '';
    render();
    revealTopic();
  }

  function search() {
    const url = new URL(location.href);
    const query = input.value.trim();
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    if (url.href !== location.href) history.replaceState(history.state, '', url);
    render();
  }

  function clearSearch() {
    input.value = '';
    search();
    input.focus({ preventScroll: true });
  }

  for (const button of buttons) {
    button.addEventListener('click', async () => {
      if (category === button.dataset.catBtn) return;
      const browsing = root.getBoundingClientRect().top < 110;
      category = button.dataset.catBtn;
      const url = new URL(location.href);
      if (url.searchParams.has('category')) url.searchParams.delete('category');
      url.hash = category === 'All' ? '' : encodeURIComponent(category);
      captureEvent('filter_changed', { filter_type: 'blog_category', filter_value: category });
      // Save the old position before filtering can shorten the document.
      const navigation = navigate(url.href, { history: 'push' });
      render();
      revealTopic();
      await navigation;
      if (browsing && location.href === url.href) {
        // A query change may have replaced the archive during navigation.
        document.querySelector('[data-blog-index]')?.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    }, { signal });
  }
  input.addEventListener('input', search, { signal });
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.isComposing && input.value) {
      event.preventDefault();
      clearSearch();
    }
  }, { signal });
  clear.addEventListener('click', clearSearch, { signal });
  window.addEventListener('hashchange', restore, { signal });
  // Chromium can apply the saved scroll offset before our popstate listener.
  // Expand the list first so Back isn't clamped by a short set of matches.
  window.navigation?.addEventListener('currententrychange', event => {
    if (event.navigationType === 'traverse') restore();
  }, { signal });
  window.addEventListener('popstate', restore, { capture: true, signal });
  document.addEventListener('astro:before-swap', () => controller.abort(), { once: true });
  restore();
  root.dataset.blogReady = 'true';
}

mountBlogFilter();
document.addEventListener('astro:page-load', mountBlogFilter);
