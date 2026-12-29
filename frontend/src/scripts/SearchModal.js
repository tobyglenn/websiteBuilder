// Site search modal (opened from the header). Queries the Pagefind index built
// at deploy time, which loads only the small index chunks a query needs, in the
// language of the current page. Article and video pages carry
// data-pagefind-filter="type:…" plus title/image/date/duration metadata.
import { captureEvent } from '../lib/analytics.js';
import { searchCopy } from '../lib/searchCopy.mjs';
import { searchDestinations, suggestedDestinations, appLinkAttribute } from '../lib/searchDestinations.mjs';

const RESULTS_PER_TYPE = 5;
const SETTLE_MS = 300;
const ICONS = {
  search: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
  close: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
  file: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>',
  video: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 13 5.2 3.5a.5.5 0 0 0 .8-.4V7.9a.5.5 0 0 0-.8-.4L16 11"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>',
  clock: '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
};

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

// Excerpts only need the indexer's highlight marks.
const safeExcerpt = text => escapeHtml(text).replaceAll('&lt;mark&gt;', '<mark>').replaceAll('&lt;/mark&gt;', '</mark>');

let pagefindPromise;
function loadPagefind() {
  const url = '/pagefind/pagefind.js';
  pagefindPromise ||= import(/* @vite-ignore */ url).then(async (pagefind) => {
    await pagefind.options?.({ excerptLength: 18 });
    return pagefind;
  });
  pagefindPromise.catch(() => {
    pagefindPromise = undefined;
  });
  return pagefindPromise;
}

async function searchType(pagefind, query, type) {
  const search = await pagefind.search(query, { filters: { type } });
  // Pagefind can return pages without a single word hit; those aren't matches.
  const results = (search?.results || []).filter((result) => !Array.isArray(result.words) || result.words.length > 0);
  const pages = await Promise.all(results.slice(0, RESULTS_PER_TYPE).map((result) => result.data()));
  return { total: results.length, pages };
}

const slugFromUrl = (url, kind) =>
  decodeURIComponent(url.match(kind === 'blog' ? /\/blog\/([^/?#]+)/ : /\/video\/([^/?#]+)/)?.[1] || url);

function renderPost(page, index) {
  const meta = page.meta || {};
  return `<a href="${escapeHtml(page.url)}" data-result-type="blog" data-result-slug="${escapeHtml(slugFromUrl(page.url, 'blog'))}" data-result-position="${index + 1}" class="flex items-start gap-3 p-3 rounded-md hover:bg-neutral-800 transition-colors group">
    <div class="flex-1 min-w-0">
      <h4 class="text-sm font-medium text-white truncate group-hover:text-blue-400 transition-colors">${escapeHtml(meta.title)}</h4>
      <p class="text-xs text-neutral-400 mt-1 line-clamp-2">${safeExcerpt(page.excerpt)}</p>
      <div class="flex items-center gap-2 mt-2 text-xs text-neutral-400">
        ${meta.category ? `<span class="bg-neutral-800 px-2 py-0.5 rounded">${escapeHtml(meta.category)}</span><span>•</span>` : ''}
        <span>${escapeHtml(meta.date || 'Undated')}</span>
      </div>
    </div>
  </a>`;
}

function renderDestination(page, index) {
  return `<a href="${escapeHtml(page.url)}" ${appLinkAttribute(page.url)} data-result-type="page" data-result-slug="${escapeHtml(page.slug)}" data-result-position="${index + 1}" class="block p-3 rounded-md text-sm font-medium text-blue-400 hover:bg-neutral-800">${escapeHtml(page.title)}</a>`;
}

function renderVideo(page, index, offset) {
  const meta = page.meta || {};
  const thumb = meta.image
    ? `<img src="${escapeHtml(meta.image)}" alt="" loading="lazy" decoding="async" class="w-full h-full object-cover" />`
    : `<div class="w-full h-full flex items-center justify-center text-neutral-400">${ICONS.video}</div>`;
  return `<a href="${escapeHtml(page.url)}" data-result-type="video" data-result-slug="${escapeHtml(slugFromUrl(page.url, 'video'))}" data-result-position="${offset + index + 1}" class="flex items-start gap-3 p-3 rounded-md hover:bg-neutral-800 transition-colors group">
    <div class="w-24 h-16 bg-neutral-800 rounded-md overflow-hidden flex-shrink-0">${thumb}</div>
    <div class="flex-1 min-w-0">
      <h4 class="text-sm font-medium text-white truncate group-hover:text-blue-400 transition-colors">${escapeHtml(meta.title)}</h4>
      <p class="text-xs text-neutral-400 mt-1 line-clamp-1">${safeExcerpt(page.excerpt)}</p>
      <div class="flex items-center gap-2 mt-2 text-xs text-neutral-400">
        ${meta.duration ? `<span class="flex items-center gap-1">${ICONS.clock}${escapeHtml(meta.duration)}</span><span>•</span>` : ''}
        <span class="bg-neutral-800 px-2 py-0.5 rounded">${escapeHtml(meta.kind || 'Video')}</span>
      </div>
    </div>
  </a>`;
}

const message = (title, detail = '') =>
  `<div class="p-6 text-center text-neutral-300"><p>${title}</p>${detail ? `<p class="text-sm mt-2">${detail}</p>` : ''}</div>`;

export function openSearchModal({ onClose }) {
  const locale = document.documentElement.lang;
  const t = searchCopy(locale);
  const overlay = document.createElement('div');
  overlay.className = 'fixed';
  overlay.innerHTML = `
    <dialog data-search-dialog aria-label="${t.title}" class="max-w-2xl bg-neutral-900 border border-neutral-700 rounded-xl shadow-2xl text-white">
      <div class="flex items-center justify-between px-4 py-2 border-b border-neutral-800">
        <span class="text-sm font-semibold text-neutral-300 uppercase tracking-wider">${t.title}</span>
        <button type="button" data-close class="text-neutral-300 p-3 rounded-lg hover:bg-neutral-800" aria-label="${t.close}">${ICONS.close}</button>
      </div>
      <div class="p-4 border-b border-neutral-800">
        <div class="relative">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">${ICONS.search}</span>
          <input type="text" data-query autofocus autocomplete="off" maxlength="120" enterkeyhint="search" aria-label="${t.label}" placeholder="${t.label}" class="w-full bg-neutral-800 border border-neutral-700 rounded-lg py-3 pl-10 pr-10 text-base text-white placeholder-neutral-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
          <button type="button" data-clear hidden class="absolute right-0 top-1/2 -translate-y-1/2 p-3 text-neutral-300 hover:text-white" aria-label="${t.clear}">${ICONS.close}</button>
        </div>
      </div>
      <div class="overflow-y-auto p-2" data-results>
        <div data-direct></div>
        <div data-full aria-live="polite"></div>
      </div>
    </dialog>`;
  const dialog = overlay.querySelector('dialog');
  const input = dialog.querySelector('[data-query]');
  const clear = dialog.querySelector('[data-clear]');
  const direct = dialog.querySelector('[data-direct]');
  const full = dialog.querySelector('[data-full]');
  const results = dialog.querySelector('[data-results]');
  const previousOverflow = document.body.style.overflow;
  let timer;
  let token = 0;
  let lastResultCount = 0;
  let resultClicked = false;
  let closed = false;
  let reported = false;

  function recordSearch(blog, videos) {
    const query = input.value.trim();
    if (reported || query.length < 2) return;
    reported = true;
    const pages = direct.querySelectorAll('a').length;
    lastResultCount = pages + (blog?.pages.length || 0) + (videos?.pages.length || 0);
    const base = { search_surface: 'site_modal', search_query_length: query.length, search_settle_ms: SETTLE_MS, content_type: 'site' };
    captureEvent('search_performed', {
      ...base, result_count: lastResultCount, page_result_count: pages,
      blog_result_count: blog?.pages.length || 0, video_result_count: videos?.pages.length || 0,
      blog_total_count: blog?.total || 0, video_total_count: videos?.total || 0,
      search_engine: blog ? 'pagefind' : 'direct',
    });
    if (lastResultCount === 0 && blog) captureEvent('search_no_results', base);
  }

  const heading = title => `<h3 class="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-neutral-400 uppercase tracking-wider">${title}</h3>`;
  async function searchContent(query, offset, current) {
    const href = `${t.page}?q=${encodeURIComponent(query)}`;
    try {
      const pagefind = await loadPagefind();
      const [blog, videos] = await Promise.all([
        searchType(pagefind, query, 'article'), searchType(pagefind, query, 'video'),
      ]);
      if (current !== token) return;
      recordSearch(blog, videos);
      if (lastResultCount === 0) {
        full.innerHTML = message(`${t.empty} “${escapeHtml(query)}”`, t.retry);
        return;
      }
      full.innerHTML = `
        ${blog.pages.length ? heading(ICONS.file + t.articles) + blog.pages.map((page, index) => renderPost(page, index + offset)).join('') : ''}
        ${videos.pages.length ? heading(ICONS.video + t.videos) + videos.pages.map((page, index) => renderVideo(page, index, offset + blog.pages.length)).join('') : ''}
        <a href="${href}" class="block px-3 py-3 text-sm font-medium text-blue-400 hover:text-blue-300">${t.all} →</a>`;
    } catch {
      if (current !== token) return;
      if (offset) recordSearch();
      full.innerHTML = message(t.error, `<a class="underline" href="${href}">${t.more}</a>`);
      captureEvent('search_error', { search_surface: 'site_modal', content_type: 'site' });
    }
  }

  function refresh() {
    const query = input.value.trim();
    const current = ++token;
    clearTimeout(timer);
    clear.hidden = !input.value;
    reported = false;
    resultClicked = false;
    results.scrollTop = 0;
    const idle = query.length < 2;
    const pages = idle ? suggestedDestinations(locale) : searchDestinations(query, locale);
    lastResultCount = idle ? 0 : pages.length;
    direct.innerHTML = pages.length ? heading(idle ? t.quick : t.destinations) + pages.map(renderDestination).join('') : '';
    full.innerHTML = idle ? '' : message(t.loading);
    if (!idle) timer = setTimeout(() => searchContent(query, pages.length, current), SETTLE_MS);
  }

  function close(reason) {
    if (closed) return;
    closed = true;
    const query = input.value.trim();
    if (query && !resultClicked) {
      captureEvent('search_abandoned', {
        search_surface: 'site_modal', search_query_length: query.length, result_count: lastResultCount,
        close_reason: reason, content_type: 'site',
      });
    }
    clearTimeout(timer);
    token += 1;
    document.removeEventListener('keydown', onKeyDown, true);
    document.removeEventListener('astro:before-swap', onSwap);
    document.body.style.overflow = previousOverflow;
    dialog.close();
    overlay.remove();
    onClose?.();
  }

  function onKeyDown(event) {
    if (event.isComposing) return;
    if (event.key === 'Escape' || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')) {
      event.preventDefault();
      event.stopPropagation();
      close(event.key === 'Escape' ? 'escape' : 'shortcut');
    } else if (event.target === input && event.key === 'ArrowDown') {
      event.preventDefault();
      results.querySelector('a')?.focus();
    } else if (event.target === input && event.key === 'Enter' && input.value.trim().length >= 2) {
      event.preventDefault();
      const first = direct.querySelector('a');
      if (first) first.click();
      else {
        resultClicked = true;
        window.location.assign(t.page + '?q=' + encodeURIComponent(input.value.trim()));
      }
    }
  }

  const onSwap = () => close('navigation');
  input.addEventListener('input', refresh);
  clear.addEventListener('click', () => {
    captureEvent('search_cleared', { search_surface: 'site_modal', content_type: 'site' });
    input.value = '';
    refresh();
    input.focus();
  });
  dialog.querySelector('[data-close]').addEventListener('click', () => close('close_button'));
  dialog.addEventListener('cancel', () => close('escape'));
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close('backdrop');
    }
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (!link) return;
    resultClicked = true;
    if (!link.dataset.resultType) return;
    recordSearch();
    captureEvent('search_result_click', {
      search_surface: 'site_modal', search_query_length: input.value.trim().length,
      content_type: link.dataset.resultType, content_slug: link.dataset.resultSlug,
      position: Number(link.dataset.resultPosition),
    });
    setTimeout(() => close('result'), 0);
  });
  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('astro:before-swap', onSwap);
  refresh();
  document.body.style.overflow = 'hidden';
  document.body.append(overlay);
  dialog.showModal();
  loadPagefind().catch(() => {});
}
