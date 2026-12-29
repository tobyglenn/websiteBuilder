import { navigate } from 'astro:transitions/client';
import { useState, useMemo, useEffect, useRef } from 'react';
import { Play, Filter, Clock, SortDesc, Eye, LoaderCircle, RefreshCw } from 'lucide-react';
import { isLikelyShortVideo, isLiveVideo as isLiveVideoMeta, parseVideoDurationSeconds } from '../lib/videoMeta.js';
import { captureEvent } from '../lib/analytics.js';

const CATALOG_MESSAGES = {
  en: {
    loading: 'Loading the full video library…',
    error: 'The full video library couldn’t load. Some videos may be missing.',
    retry: 'Try again',
  },
  de: {
    loading: 'Die vollständige Videothek wird geladen…',
    error: 'Die Videothek konnte nicht vollständig geladen werden. Einige Videos fehlen möglicherweise.',
    retry: 'Erneut versuchen',
  },
  es: {
    loading: 'Cargando la videoteca completa…',
    error: 'No se pudo cargar la videoteca completa. Es posible que falten algunos vídeos.',
    retry: 'Volver a intentar',
  },
  pt: {
    loading: 'Carregando a videoteca completa…',
    error: 'Não foi possível carregar a videoteca completa. Alguns vídeos podem estar faltando.',
    retry: 'Tentar novamente',
  },
  hi: {
    loading: 'पूरी वीडियो लाइब्रेरी लोड हो रही है…',
    error: 'पूरी वीडियो लाइब्रेरी लोड नहीं हो सकी। कुछ वीडियो शायद दिखाई न दें।',
    retry: 'फिर कोशिश करें',
  },
};

const CATEGORIES = [
  { id: 'all', name: 'All' },
  { id: 'speediance', name: 'Speediance' },
  { id: 'bjj', name: 'BJJ' },
  { id: 'wearables', name: 'Wearables' },
  { id: 'transformation', name: 'Transformation' },
  { id: 'training', name: 'Training' },
  { id: 'coding', name: 'Coding' },
  { id: 'games', name: 'Games' },
  { id: 'finance', name: 'Personal finance' },
  { id: 'shorts', name: 'Shorts' },
];

const CATEGORY_BADGE_STYLES = {
  speediance: 'bg-blue-600 text-white',
  bjj: 'bg-emerald-700 text-white',
  wearables: 'bg-cyan-700 text-white',
  transformation: 'bg-green-700 text-white',
  training: 'bg-orange-700 text-white',
  coding: 'bg-indigo-600 text-white',
  games: 'bg-purple-700 text-white',
  finance: 'bg-teal-700 text-white',
  shorts: 'bg-sky-700 text-white',
  all: 'bg-black/75 text-white',
};

const SORT_OPTIONS = [
  { id: 'newest', name: 'Newest First' },
  { id: 'oldest', name: 'Oldest First' },
  { id: 'shortest', name: 'Shortest First' },
  { id: 'longest', name: 'Longest First' },
  { id: 'popular', name: 'Most Popular' },
];

const DURATION_FILTERS = [
  { id: 'all', name: 'All', compact: 'All' },
  { id: 'short', name: 'Short (<5 min)', compact: '<5 min' },
  { id: 'medium', name: 'Medium (5-20 min)', compact: '5–20 min' },
  { id: 'long', name: 'Long (20+ min)', compact: '20+ min' },
];

// Scroll only the topics. Opening a category URL must not jump down the page.
function revealTopic(row, button) {
  if (!button || row.scrollWidth <= row.clientWidth) return;
  const bounds = row.getBoundingClientRect();
  const item = button.getBoundingClientRect();
  if (item.left < bounds.left) row.scrollLeft += item.left - bounds.left - 8;
  else if (item.right > bounds.right) row.scrollLeft += item.right - bounds.right + 8;
}

function moveTopicFocus(event) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const row = event.currentTarget;
  const target = event.target;
  const next = {
    ArrowLeft: target.previousElementSibling,
    ArrowRight: target.nextElementSibling,
    Home: row.firstElementChild,
    End: row.lastElementChild,
  }[event.key];
  if (!next) return;
  event.preventDefault();
  next.focus({ preventScroll: true });
  revealTopic(row, next);
}

function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedValue(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

const getCategoryFromLocation = () => {
  if (typeof window === 'undefined') return 'all';
  const params = new URLSearchParams(window.location.search);
  const cat = (params.get('cat') || params.get('category'))?.toLowerCase();
  if (cat && CATEGORIES.some(c => c.id === cat)) {
    return cat;
  }

  const hashCategory = window.location.hash.replace(/^#/, '').toLowerCase();
  if (hashCategory && CATEGORIES.some(c => c.id === hashCategory)) {
    return hashCategory;
  }

  return 'all';
};

function resolveVideoCategories(video) {
  if (!video) return ['training'];

  const cats = [];
  if (video.category && video.category !== 'all') {
    cats.push(video.category);
  }
  if (Array.isArray(video.tags)) {
    video.tags.forEach(t => {
      const normalized = t === 'tech' ? 'wearables' : t === 'methodology' ? 'training' : t;
      if (CATEGORIES.some(c => c.id === normalized) && !cats.includes(normalized)) {
        cats.push(normalized);
      }
    });
  }

  if (cats.length === 0) cats.push('training');
  return cats;
}

function resolveThumbnail(video) {
  if (video.thumbnail) return video.thumbnail;
  if (video.id) {
    return `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
  }
  return null;
}

function resolveDurationLabel(video) {
  const raw = String(video.duration_formatted || video.duration || '').trim();
  if (!raw || raw === '0:00' || raw === 'P0D') return null;
  if (raw.toUpperCase() === 'LIVE') return 'LIVE';
  return raw;
}

function formatViews(count) {
  const num = Number(count);
  if (!Number.isFinite(num) || num <= 0) return '0 views';

  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M views`;
  }

  if (num >= 1000) {
    return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}K views`;
  }

  return `${num.toLocaleString('en-US')} views`;
}

export default function VideoGrid({ limit = null, showFilters = true, videos = [], hideShortsByDefault = false, pageSize = 48, videosJsonUrl = null }) {
  const [hydrated, setHydrated] = useState(false);
  // Browser translators must not mutate React's SSR markup before hydration.
  // Release the hold after React commits, rather than at Astro's hydrate event.
  useEffect(() => setHydrated(true), []);
  // Paginated mode (used by /videos/): only the first page of videos is passed
  // as a prop so the initial HTML stays small; the rest loads from videosJsonUrl.
  const isPaginated = !limit && Boolean(videosJsonUrl);
  const [extraVideos, setExtraVideos] = useState([]);
  const [catalogStatus, setCatalogStatus] = useState('loading');
  const catalogReady = !isPaginated || catalogStatus === 'ready';
  const locale = hydrated ? document.documentElement.lang.split('-')[0] : 'en';
  const messages = CATALOG_MESSAGES[locale] ?? CATALOG_MESSAGES.en;
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const baseVideos = videos;
  const sourceVideos = useMemo(() => {
    if (extraVideos.length === 0) return baseVideos;
    const seenIds = new Set(baseVideos.map((v) => v.id));
    return [...baseVideos, ...extraVideos.filter((v) => !seenIds.has(v.id))];
  }, [baseVideos, extraVideos]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [durationFilter, setDurationFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 700);
  const [includeShorts, setIncludeShorts] = useState(!hideShortsByDefault);
  const lastSearchEvent = useRef('');
  const topicRow = useRef(null);
  const searchField = useRef(null);

  useEffect(() => {
    const row = topicRow.current;
    if (!row) return;
    const revealSelected = () => revealTopic(row, row.querySelector('[aria-pressed="true"]'));
    revealSelected();
    const observer = new ResizeObserver(revealSelected);
    observer.observe(row);
    return () => observer.disconnect();
  }, [selectedCategory, catalogReady, includeShorts, showFilters]);

  // The first page contains only full videos. Keep it usable while fetching the
  // complete catalog, but don't report counts or empty results from a partial list.
  useEffect(() => {
    if (!isPaginated || !['loading', 'retrying'].includes(catalogStatus)) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    let cancelled = false;

    async function loadCatalog() {
      try {
        const response = await fetch(videosJsonUrl, {
          signal: controller.signal,
          cache: catalogStatus === 'retrying' ? 'reload' : 'default',
        });
        if (!response.ok) throw new Error('Video catalog unavailable');
        const data = await response.json();
        const rows = Array.isArray(data) ? data : data?.videos;
        if (
          !Array.isArray(rows) ||
          !rows.length ||
          rows.some(row => !row?.id || typeof row.title !== 'string' || typeof (row.description ?? '') !== 'string')
        ) {
          throw new Error('Invalid video catalog');
        }
        if (cancelled) return;
        setExtraVideos(rows);
        setCatalogStatus('ready');
      } catch {
        if (!cancelled) setCatalogStatus('error');
      } finally {
        window.clearTimeout(timer);
      }
    }

    void loadCatalog();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isPaginated, videosJsonUrl, catalogStatus]);

  const handleLoadMore = () => {
    const next = visibleCount + pageSize;
    setVisibleCount(next);
    captureEvent('videos_load_more', {
      visible_count: next,
      content_type: 'video',
    });
  };

  // Reset to the first page whenever the result set changes.
  const isFirstFilterRun = useRef(true);
  useEffect(() => {
    if (isFirstFilterRun.current) {
      isFirstFilterRun.current = false;
      return;
    }
    setVisibleCount(pageSize);
  }, [selectedCategory, sortBy, durationFilter, searchQuery, includeShorts, pageSize]);

  const applyCategory = (catId) => {
    setSelectedCategory(catId);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (catId === 'all') {
        url.searchParams.delete('cat');
        url.searchParams.delete('category');
      } else {
        url.searchParams.set('cat', catId);
        url.searchParams.delete('category');
      }
      url.hash = '';
      // Let Astro own history entries so Back/Forward completes before the next navigation.
      void navigate(url.pathname + url.search, { history: 'push' });
    }
  };

  const handleCategorySelect = (catId) => {
    applyCategory(catId);
    captureEvent('filter_changed', {
      filter_type: 'video_category',
      filter_value: catId,
    });
  };

  // Sync with URL state (?cat=bjj or #bjj) and listen to popstate
  useEffect(() => {
    const syncCategory = () => {
      const currentCat = getCategoryFromLocation();
      setSelectedCategory(currentCat);
      if (currentCat === 'shorts') setIncludeShorts(true);
    };
    syncCategory();

    const params = new URLSearchParams(window.location.search);
    const legacySearch = params.get('q')?.trim() || '';
    if (legacySearch) {
      setSearchInput(legacySearch);
      setSearchQuery(legacySearch);
    }

    window.addEventListener('popstate', syncCategory);
    return () => window.removeEventListener('popstate', syncCategory);
  }, []);

  // Debounce search input for smoother client-side filtering
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const processedVideos = useMemo(() => {
    return sourceVideos.map(v => {
      const title = v.title || '';
      const description = v.description || '';
      const publishedRaw = v.publishedAt || v.published_at || v.publishedAt || '2026-02-18';
      const publishedDate = String(publishedRaw).split('T')[0] || '2026-02-18';

      const isLive = isLiveVideoMeta(v);
      const durationLabel = resolveDurationLabel(v);

      return {
        ...v,
        title,
        description,
        categories: resolveVideoCategories(v),
        thumbnail: resolveThumbnail(v),
        published_at: publishedDate,
        dateObj: new Date(publishedRaw || '2026-02-18T00:00:00Z'),
        durationSec: parseVideoDurationSeconds(v.duration_iso || v.duration_formatted || v.duration || 'PT0S'),
        durationLabel,
        durationBadgeText: isLive ? 'LIVE' : durationLabel,
        is_live: isLive,
        is_short: isLikelyShortVideo(v),
        viewCount: Number(v.viewCount ?? v.view_count ?? 0),
      };
    });
  }, [sourceVideos]);

  const visibleSourceVideos = useMemo(() => {
    if (includeShorts) {
      return processedVideos;
    }

    return processedVideos.filter(v => !v.is_short);
  }, [processedVideos, includeShorts]);

  const shortsCount = useMemo(() => {
    return processedVideos.filter(v => v.is_short).length;
  }, [processedVideos]);

  const visibleCategories = useMemo(() => {
    if (includeShorts) {
      return CATEGORIES;
    }

    return CATEGORIES.filter(cat => cat.id !== 'shorts');
  }, [includeShorts]);

  // Count videos per category for UI badges
  const categoryCounts = useMemo(() => {
    const counts = {
      all: visibleSourceVideos.length,
      shorts: shortsCount,
    };

    CATEGORIES.forEach(cat => {
      if (cat.id !== 'all' && cat.id !== 'shorts') {
        counts[cat.id] = visibleSourceVideos.filter(v => v.categories.includes(cat.id)).length;
      }
    });

    return counts;
  }, [visibleSourceVideos, shortsCount]);

  const filteredVideos = useMemo(() => {
    let result = [...visibleSourceVideos];

    // Keep stream cards, since LIVE badge is now shown in-grid.

    // Category filter logic
    if (selectedCategory === 'shorts') {
      result = result.filter(v => v.is_short);
    } else if (selectedCategory !== 'all') {
      result = result.filter(v => v.categories?.includes(selectedCategory));
    }

    // Search filter (title + description, case-insensitive)
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(v => {
        const title = v.title?.toLowerCase() || '';
        const description = v.description?.toLowerCase() || '';
        return title.includes(query) || description.includes(query);
      });
    }

    // Duration filter (seconds)
    if (durationFilter === 'short') {
      result = result.filter(v => v.durationSec > 0 && v.durationSec < 300);
    } else if (durationFilter === 'medium') {
      result = result.filter(v => v.durationSec >= 300 && v.durationSec < 1200);
    } else if (durationFilter === 'long') {
      result = result.filter(v => v.durationSec >= 1200);
    }

    // Sort
    result = result.sort((a, b) => {
      if (sortBy === 'newest') return b.dateObj - a.dateObj;
      if (sortBy === 'oldest') return a.dateObj - b.dateObj;
      if (sortBy === 'shortest') return a.durationSec - b.durationSec;
      if (sortBy === 'longest') return b.durationSec - a.durationSec;
      if (sortBy === 'popular') return b.viewCount - a.viewCount;
      return 0;
    });

    if (limit) return result.slice(0, limit);
    return result;
  }, [visibleSourceVideos, selectedCategory, sortBy, durationFilter, searchQuery, limit]);

  const pagedVideos = isPaginated ? filteredVideos.slice(0, visibleCount) : filteredVideos;

  useEffect(() => {
    const settledQuery = debouncedSearchQuery.trim();
    if (
      !catalogReady ||
      settledQuery.length < 2 ||
      searchQuery !== settledQuery ||
      searchInput.trim() !== settledQuery
    ) {
      if (!settledQuery) lastSearchEvent.current = '';
      return;
    }
    const searchKey = `${settledQuery}:${filteredVideos.length}`;
    if (lastSearchEvent.current === searchKey) return;
    lastSearchEvent.current = searchKey;
    captureEvent('search_performed', {
      search_surface: 'video_grid',
      search_query_length: settledQuery.length,
      result_count: filteredVideos.length,
      search_settle_ms: 700,
      content_type: 'video',
    });
    if (filteredVideos.length === 0) {
      captureEvent('search_no_results', {
        search_surface: 'video_grid',
        search_query_length: settledQuery.length,
        search_settle_ms: 700,
        content_type: 'video',
      });
    }
  }, [catalogReady, debouncedSearchQuery, searchInput, searchQuery, filteredVideos.length]);

  return (
    <div className="min-w-0 space-y-4 md:space-y-6" data-video-grid translate={hydrated ? undefined : 'no'}>
      {showFilters && (
        <div className="flex min-w-0 flex-col gap-2 pb-3 md:gap-4 md:pb-5 border-b border-neutral-800">
          <div className="flex min-w-0 items-start gap-2">
            <div
              ref={topicRow}
              role="group"
              aria-label="Filter videos by topic"
              onKeyDown={moveTopicFocus}
              className="flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain scroll-px-2 [scrollbar-width:thin]"
            >
              {visibleCategories.map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={selectedCategory === cat.id}
                  onClick={() => handleCategorySelect(cat.id)}
                  className={`min-h-11 shrink-0 whitespace-nowrap px-3 py-2 rounded-full text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current ${
                    selectedCategory === cat.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-neutral-800 text-neutral-400 border border-neutral-800 hover:border-neutral-600 hover:text-white'
                  }`}
                >
                  {cat.name}{catalogReady ? ` (${categoryCounts[cat.id] ?? 0})` : ''}
                </button>
              ))}
            </div>
            {hideShortsByDefault && (!catalogReady || shortsCount > 0 || includeShorts) && (
              <button
                type="button"
                onClick={() => {
                  const nextValue = !includeShorts;
                  setIncludeShorts(nextValue);
                  if (!nextValue && selectedCategory === 'shorts') applyCategory('all');
                  captureEvent('filter_changed', {
                    filter_type: 'include_shorts',
                    filter_value: nextValue ? 'show' : 'hide',
                  });
                }}
                className={`min-h-11 shrink-0 px-2.5 sm:px-3 py-2 rounded-full text-[13px] sm:text-sm font-medium transition-colors border ${
                  includeShorts
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-neutral-900 text-neutral-300 border-neutral-700 hover:text-white hover:border-sky-500/60'
                }`}
              >
                {includeShorts ? 'Hide Shorts' : 'Show Shorts'}
                {catalogReady && <span className="max-sm:sr-only">{` (${shortsCount})`}</span>}
              </button>
            )}
          </div>

          {/* Bottom Row: Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 md:gap-3">
            <div className="flex w-full min-w-0 items-center gap-2 lg:w-auto">
              {/* Search Input */}
              <div className="relative min-w-0 flex-1 lg:flex-none">
                <input
                  ref={searchField}
                  type="text"
                  aria-label="Search video titles or descriptions"
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                  placeholder="Search videos…"
                  className={`min-h-11 w-full lg:w-72 bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-400 py-2 pl-3 ${searchInput ? 'pr-14' : 'pr-2'} rounded-lg text-base md:text-sm focus:outline-none focus:border-blue-500`}
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      setSearchQuery('');
                      searchField.current?.focus();
                      captureEvent('search_cleared', {
                        content_type: 'video',
                      });
                    }}
                    className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 px-2 text-xs rounded-lg text-neutral-300 hover:text-white hover:bg-neutral-800"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Sort Dropdown */}
              <div className="relative shrink-0">
                <select
                  aria-label="Sort videos"
                  value={sortBy}
                  onChange={e => {
                    setSortBy(e.target.value);
                    captureEvent('filter_changed', {
                      filter_type: 'video_sort',
                      filter_value: e.target.value,
                    });
                  }}
                  className="min-h-11 appearance-none bg-neutral-900 border border-neutral-800 text-neutral-300 py-2 pl-2.5 pr-8 rounded-lg text-sm focus:outline-none focus:border-blue-500 cursor-pointer hover:text-white"
                >
                  {SORT_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name}
                    </option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-neutral-400">
                  <SortDesc size={14} />
                </div>
              </div>
            </div>

            <div role="group" aria-label="Filter by duration" className="flex w-full items-center gap-1.5 sm:w-auto">
              {DURATION_FILTERS.map(filter => (
                <button
                  key={filter.id}
                  type="button"
                  aria-pressed={durationFilter === filter.id}
                  onClick={() => {
                    setDurationFilter(filter.id);
                    captureEvent('filter_changed', {
                      filter_type: 'video_duration',
                      filter_value: filter.id,
                    });
                  }}
                  className={`min-h-11 min-w-11 grow px-1 sm:px-3 py-2 rounded-lg text-[13px] sm:text-sm border transition-colors ${
                    durationFilter === filter.id
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:text-white hover:border-neutral-600'
                  }`}
                >
                  <span className="sm:hidden">{filter.compact}</span>
                  <span className="hidden sm:inline">{filter.name}</span>
                </button>
              ))}
            </div>

            {catalogReady && (
              <div role="status" className="min-w-0 text-[13px] sm:text-sm text-neutral-400 sm:text-right wrap-anywhere">
                {searchQuery ? (
                  <>
                    Searching for <span className="text-blue-400">“{searchQuery}”</span> • {filteredVideos.length} result{filteredVideos.length === 1 ? '' : 's'}
                  </>
                ) : (
                  <>
                    {isPaginated ? (
                      <>Showing {pagedVideos.length} of {filteredVideos.length} videos</>
                    ) : (
                      <>Showing {filteredVideos.length} videos</>
                    )}
                    {hideShortsByDefault && !includeShorts && shortsCount > 0 ? ` • ${shortsCount} shorts hidden` : ''}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {!catalogReady && hydrated && (
        catalogStatus === 'error' ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-700 bg-neutral-900 p-4">
            <p role="alert" className="text-sm text-neutral-300">{messages.error}</p>
            <button
              type="button"
              onClick={() => setCatalogStatus('retrying')}
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <RefreshCw size={16} aria-hidden="true" />
              {messages.retry}
            </button>
          </div>
        ) : (
          <div role="status" className="flex items-center gap-2 text-sm text-neutral-300">
            <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden="true" />
            {messages.loading}
          </div>
        )
      )}

      {filteredVideos.length === 0 ? catalogReady && (
        <div className="text-center py-16 bg-neutral-900/30 rounded-xl border border-neutral-800 border-dashed">
          <Filter className="w-12 h-12 text-neutral-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">No videos found</h2>
          <p className="text-neutral-400">Try adjusting filters or categories.</p>
          {selectedCategory !== 'all' && (
            <button
              onClick={() => handleCategorySelect('all')}
              className="mt-4 text-blue-400 hover:underline"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {pagedVideos.map((video, index) => {
            const primaryCategory = video.categories?.[0];
            const categoryStyle = CATEGORY_BADGE_STYLES[primaryCategory] || CATEGORY_BADGE_STYLES.all;
            const isLive = Boolean(video.is_live);

            return (
              <a
                key={video.id}
                href={`/video/${video.id}/`}
                onClick={() => {
                  if (searchQuery) {
                    captureEvent('search_result_click', {
                      search_query_length: searchQuery.length,
                      content_type: 'video',
                      content_slug: video.id,
                      position: index + 1,
                    });
                  }
                }}
                data-analytics-event="content_card_click"
                data-analytics-content-type="video"
                data-analytics-content-slug={video.id}
                data-analytics-content-title={video.title}
                data-pagefind-filter="category:video"
                data-pagefind-meta={`category:${primaryCategory || 'video'}`}
                className="group block bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden transition-all hover:-translate-y-1 hover:shadow-xl hover:border-neutral-700"
              >
                {/* Thumbnail Container */}
                <div className="theme-image-overlay aspect-video relative overflow-hidden bg-neutral-950">
                  {video.thumbnail ? (
                    <img
                      src={video.thumbnail}
                      alt={video.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-all duration-500 transform group-hover:scale-105 group-hover:brightness-110"
                    />
                  ) : (
                    <div className="w-full h-full bg-neutral-950 flex items-center justify-center">
                      <Play className="w-10 h-10 text-neutral-600" />
                    </div>
                  )}

                  {/* Soft edge + hover overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />

                  {/* Play Button Overlay */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black/20 backdrop-blur-[2px]">
                    <div className="bg-blue-600 p-3 rounded-full shadow-lg transform scale-90 group-hover:scale-100 transition-transform">
                      <Play className="w-6 h-6 text-white fill-white" />
                    </div>
                  </div>

                  {/* Duration / LIVE badge */}
                  {video.durationBadgeText && (
                    <div
                      className={`absolute bottom-2 right-2 rounded px-2 py-1 text-[11px] font-semibold tracking-wide flex items-center gap-1.5 ${
                        isLive
                          ? 'bg-red-700 text-white border border-red-400/60'
                          : 'bg-black/75 text-white border border-white/10'
                      }`}
                    >
                      {isLive ? (
                        <>
                          <span className="inline-block h-1.5 w-1.5 rounded-full bg-red-100 animate-pulse" />
                          <span>LIVE</span>
                        </>
                      ) : (
                        <>
                          <Clock size={12} className="stroke-current" />
                          <span>{video.durationBadgeText}</span>
                        </>
                      )}
                    </div>
                  )}

                  {/* Shorts cut from this video, listed on its page */}
                  {video.shorts_count > 0 && (
                    <div className="absolute bottom-2 left-2 rounded bg-black/75 border border-white/10 px-2 py-1 text-[11px] font-semibold text-white">
                      +{video.shorts_count} Short{video.shorts_count === 1 ? '' : 's'}
                    </div>
                  )}

                  {/* Category Badge (Top Left) */}
                  {primaryCategory && primaryCategory !== 'all' && (
                    <div className="absolute top-2 left-2">
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider shadow-sm ${categoryStyle}`}>
                        {CATEGORIES.find(c => c.id === primaryCategory)?.name || primaryCategory}
                      </span>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-4">
                  <h2 className="text-base font-bold text-white line-clamp-2 leading-snug group-hover:text-blue-400 transition-colors mb-2">
                    {video.title}
                  </h2>
                  <div className="flex items-center justify-between text-xs text-neutral-400">
                    <span>{video.published_at}</span>
                    <div className="flex items-center space-x-1 text-neutral-400 text-xs">
                      <Eye size={12} className="stroke-current" />
                      <span>{formatViews(video.viewCount)}</span>
                    </div>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
          {isPaginated && catalogReady && filteredVideos.length > pagedVideos.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={handleLoadMore}
                className="px-8 py-3 rounded-full text-sm font-semibold transition-all bg-blue-600 text-white hover:bg-blue-700"
              >
                Load more videos ({filteredVideos.length - pagedVideos.length} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
