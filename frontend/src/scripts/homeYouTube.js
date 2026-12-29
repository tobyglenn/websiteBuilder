import { captureEvent } from '../lib/analytics.js';
import { selectHomeVideo } from '../lib/homeVideoRotation.mjs';

// v2: v1 could hold an 'all' saved while All was the default, not picked by the visitor.
const storageKey = 'toft-home-youtube-v2';
const normalize = (value) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const topics = {
  coding: 'Programación Programação Programmierung कोडिंग',
  games: 'Juegos Jogos Spiele गेम',
  training: 'Entrenamiento Treino ट्रेनिंग',
  finance: 'Finanzas Finanças Finanzen वित्त',
  transformation: 'Transformación Transformação Veränderung बदलाव',
  wearables: 'Dispositivos वियरेबल्स',
};

function chooseFeature(root) {
  const feature = root.querySelector('[data-features]');
  if (!feature) return;
  const videos = JSON.parse(feature.dataset.features);
  if (videos.length < 2) return;
  const key = 'toft-home-feature';
  let previous;
  try { previous = localStorage.getItem(key); } catch { /* Optional. */ }
  const item = selectHomeVideo(videos, previous);
  try { localStorage.setItem(key, item.id); } catch { /* Daily rotation still works. */ }
  const cover = feature.querySelector('.yt-cover');
  if (cover.dataset.analyticsContentSlug === item.id) return;
  feature.querySelector('.yt-title').textContent = item.title;
  feature.querySelector('.yt-copy p').textContent = item.description;
  cover.querySelector('.yt-time').textContent = item.duration;
  cover.querySelector('img').src = item.image;
  cover.setAttribute('aria-label', cover.dataset.watchLabel + ' · ' + item.title + ' · ' + item.duration);
  for (const link of feature.querySelectorAll('a')) {
    link.href = link.classList.contains('yt-source') ? 'https://www.youtube.com/watch?v=' + item.id : '/video/' + item.id + '/';
    link.dataset.analyticsContentSlug = item.id;
    link.dataset.analyticsContentTitle = item.title;
  }
}

function mountYouTube() {
  const root = document.querySelector('#youtube[data-home-panel]');
  if (!root || root.dataset.ready) return;
  root.dataset.ready = 'true';
  const get = (selector) => root.querySelector(selector);
  chooseFeature(root);
  const grid = get('.yt-grid');
  const template = grid.firstElementChild.cloneNode(true);
  template.querySelector('img').removeAttribute('src');
  const pageSize = grid.childElementCount;
  const input = get('input');
  const more = get('.yt-more');
  const filters = Array.from(root.querySelectorAll('[data-filter]'));
  const count = get('.yt-count');
  const controller = new AbortController();
  const { signal } = controller;
  const date = new Intl.DateTimeFormat(root.lang, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const defaultFormat = root.dataset.defaultFormat;
  let format = defaultFormat;
  let limit = pageSize;
  let catalog;
  let loading = false;
  let searchTimer;
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (
      saved &&
      typeof saved.query === 'string' &&
      filters.some((b) => b.dataset.filter === saved.format)
    ) {
      input.value = saved.query.slice(0, 120);
      format = saved.format;
    }
  } catch {
    /* Storage may be disabled. */
  }

  function fallback(img) {
    // Some uploads only have a standard preview. Never substitute artwork
    // from a different video when a thumbnail is missing or blocked.
    const cover = img.closest('.yt-cover');
    if (cover && img.src.includes('/maxresdefault.jpg')) {
      img.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(cover.dataset.analyticsContentSlug) + '/hqdefault.jpg';
    } else {
      img.hidden = true;
    }
  }
  root.addEventListener(
    'error',
    (e) => {
      if (e.target instanceof HTMLImageElement) fallback(e.target);
    },
    { capture: true, signal }
  );
  root.querySelectorAll('img').forEach((img) => {
    if (img.complete && !img.naturalWidth) fallback(img);
  });

  function cardFor(video) {
    const card = template.cloneNode(true);
    const id = encodeURIComponent(video.id);
    card.href = video.is_short ? 'https://www.youtube.com/shorts/' + id : '/video/' + id + '/';
    if (video.is_short) {
      card.target = '_blank';
      card.rel = 'noopener noreferrer';
    } else {
      card.removeAttribute('target');
      card.removeAttribute('rel');
    }
    card.dataset.analyticsContentSlug = video.id;
    card.dataset.analyticsContentTitle = video.title;
    const image = card.querySelector('img');
    image.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(video.id) + '/hqdefault.jpg';
    card.querySelector('h3').textContent = video.title;
    card.querySelector('.yt-time').textContent = video.duration_formatted || '';
    card.querySelector('.yt-meta').textContent =
      (video.is_short ? root.dataset.short : root.dataset.full) +
      ' • ' +
      date.format(new Date(video.published_at));
    return card;
  }

  async function show(append = false) {
    if (loading) return;
    if (!catalog) {
      loading = true;
      count.textContent = root.dataset.loading;
      more.disabled = true;
      get('.yt-error').hidden = true;
      grid.setAttribute('aria-busy', 'true');
      try {
        const response = await fetch('/videos/all.json', { signal });
        if (!response.ok) throw new Error('Video catalog unavailable');
        const { videos } = await response.json();
        if (signal.aborted) return;
        catalog = videos.sort((a, b) => b.published_at.localeCompare(a.published_at));
      } catch {
        if (signal.aborted) return;
        count.textContent = '';
        get('.yt-error').hidden = false;
        more.hidden = true;
        return;
      } finally {
        loading = false;
        more.disabled = false;
        grid.removeAttribute('aria-busy');
      }
    }
    const terms = normalize(input.value.trim()).split(/\s+/);
    const rows = catalog.filter((v) => {
      if (format !== 'all' && v.is_short !== (format === 'short')) return false;
      const text = normalize([v.title, v.category, topics[v.category]].join(' '));
      return terms.every((t) => text.includes(t));
    });
    if (!append) grid.replaceChildren();
    const start = grid.childElementCount;
    if (append) limit += pageSize;
    grid.append(...rows.slice(start, limit).map(cardFor));
    more.hidden = rows.length <= limit;
    get('.yt-empty').hidden = rows.length !== 0;
    count.textContent =
      rows.length.toLocaleString(root.lang) +
      ' ' +
      (rows.length === 1 ? root.dataset.singular : root.dataset.plural);
    if (append) {
      grid.children[start]?.focus();
      captureEvent('videos_load_more', {
        visible_count: grid.childElementCount,
        content_type: 'video',
      });
    }
    clearTimeout(searchTimer);
    if (!append && input.value.trim()) {
      searchTimer = setTimeout(() => {
        const properties = {
          search_surface: 'homepage_youtube',
          result_count: rows.length,
          content_type: 'video',
        };
        captureEvent('search_performed', properties);
        if (!rows.length) captureEvent('search_no_results', properties);
      }, 700);
    }
  }
  function apply() {
    limit = pageSize;
    filters.forEach((b) => b.setAttribute('aria-pressed', String(format === b.dataset.filter)));
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ query: input.value, format }));
    } catch {
      /* Optional */
    }
    show();
  }

  get('.yt-formats').hidden = false;
  get('.yt-find').hidden = false;
  more.hidden = false;
  more.addEventListener('click', () => show(true), { signal });
  input.addEventListener('input', apply, { signal });
  filters.forEach((b) =>
    b.addEventListener(
      'click',
      () => {
        format = b.dataset.filter;
        captureEvent('filter_changed', { filter_type: 'video_format', filter_value: format });
        apply();
      },
      { signal }
    )
  );
  get('.yt-empty button').addEventListener(
    'click',
    () => {
      format = defaultFormat;
      input.value = '';
      apply();
      input.focus();
    },
    { signal }
  );
  get('.yt-error button').addEventListener(
    'click',
    () => {
      input.focus();
      show();
    },
    { signal }
  );
  if (format !== defaultFormat || input.value) apply();
  const cover = get('.yt-cover');
  if (cover) captureEvent('homepage_video_selection', {
    mode: 'featured',
    video_id: cover.dataset.analyticsContentSlug,
  });
  document.addEventListener(
    'astro:before-swap',
    () => {
      clearTimeout(searchTimer);
      controller.abort();
      delete root.dataset.ready;
    },
    { once: true }
  );
}

mountYouTube();
document.addEventListener('astro:page-load', mountYouTube);
