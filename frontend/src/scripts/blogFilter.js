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
  // Keep the different English and translated button styles defined in their templates.
  const selectedStyle = buttons.find(button => button.ariaPressed === 'true')?.className;
  const idleStyle = buttons.find(button => button.ariaPressed === 'false')?.className;
  const categories = new Set(buttons.map(button => button.dataset.catBtn));
  const hasCopies = root.querySelector('[data-lead-copy]');
  const cards = [...root.querySelectorAll('[data-post-card]')].map(card => ({
    card,
    lead: hasCopies && card.closest('[data-lead-section]'),
    copy: card.hasAttribute('data-lead-copy'),
    text: card.dataset.search || [card.dataset.title, card.dataset.excerpt, card.dataset.tags].join(' '),
  }));
  let category = 'All';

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
      button.className = selected ? selectedStyle : idleStyle;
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
    button.addEventListener('click', () => {
      if (category === button.dataset.catBtn) return;
      category = button.dataset.catBtn;
      const url = new URL(location.href);
      if (url.searchParams.has('category')) url.searchParams.delete('category');
      url.hash = category === 'All' ? '' : encodeURIComponent(category);
      render();
      captureEvent('filter_changed', { filter_type: 'blog_category', filter_value: category });
      void navigate(url.href, { history: 'push' });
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
  window.addEventListener('popstate', restore, { signal });
  document.addEventListener('astro:before-swap', () => controller.abort(), { once: true });
  restore();
  root.dataset.blogReady = 'true';
}

mountBlogFilter();
document.addEventListener('astro:page-load', mountBlogFilter);
