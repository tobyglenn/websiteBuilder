import { navigate } from 'astro:transitions/client';
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Play, Filter, Clock, SortDesc, Eye } from 'lucide-react';
import { isLikelyShortVideo, isLiveVideo as isLiveVideoMeta, parseVideoDurationSeconds } from '../lib/videoMeta.js';
import { captureEvent, cleanAnalyticsText } from '../lib/analytics.js';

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
  bjj: 'bg-emerald-600 text-white',
  wearables: 'bg-cyan-600 text-white',
  transformation: 'bg-green-600 text-white',
  training: 'bg-orange-600 text-white',
  coding: 'bg-indigo-600 text-white',
  games: 'bg-purple-700 text-white',
  finance: 'bg-teal-700 text-white',
  shorts: 'bg-sky-600 text-white',
  all: 'bg-neutral-800 text-neutral-300',
};

const SORT_OPTIONS = [
  { id: 'newest', name: 'Newest First' },
  { id: 'oldest', name: 'Oldest First' },
  { id: 'shortest', name: 'Shortest First' },
  { id: 'longest', name: 'Longest First' },
  { id: 'popular', name: 'Most Popular' },
];

const DURATION_FILTERS = [
  { id: 'all', name: 'All' },
  { id: 'short', name: 'Short (<5 min)' },
  { id: 'medium', name: 'Medium (5-20 min)' },
  { id: 'long', name: 'Long (20+ min)' },
];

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
  const [hasLoadedAllVideos, setHasLoadedAllVideos] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const loadAllAttempted = useRef(false);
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

  const ensureAllVideos = async () => {
    if (hasLoadedAllVideos || loadAllAttempted.current || !videosJsonUrl) return hasLoadedAllVideos;
    loadAllAttempted.current = true;
    setIsLoadingMore(true);
    try {
      const response = await fetch(videosJsonUrl);
      if (!response.ok) throw new Error(`videos data request failed: ${response.status}`);
      const data = await response.json();
      setExtraVideos(Array.isArray(data) ? data : data.videos || []);
      setHasLoadedAllVideos(true);
      return true;
    } catch {
      loadAllAttempted.current = false;
      return false;
    } finally {
      setIsLoadingMore(false);
    }
  };

  // Paginated grids fetch the remaining videos in the background so filters
  // and counts stay correct without bloating the initial HTML payload.
  useEffect(() => {
    if (isPaginated) {
      ensureAllVideos();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaginated]);

  const handleLoadMore = async () => {
    if (isLoadingMore) return;
    if (isPaginated) {
      const loaded = await ensureAllVideos();
      if (!loaded) return;
    }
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

  const handleCategorySelect = (catId) => {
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
    captureEvent('filter_changed', {
      filter_type: 'video_category',
      filter_value: catId,
    });
  };

  // Sync with URL state (?cat=bjj or #bjj) and listen to popstate
  useEffect(() => {
    const initialCat = getCategoryFromLocation();
    if (initialCat && CATEGORIES.some(c => c.id === initialCat)) {
      setSelectedCategory(initialCat);
      if (initialCat === 'shorts') setIncludeShorts(true);
    }

    const params = new URLSearchParams(window.location.search);
    const legacySearch = params.get('q')?.trim() || '';
    if (legacySearch) {
      setSearchInput(legacySearch);
      setSearchQuery(legacySearch);
    }

    const onPopState = () => {
      const currentCat = getCategoryFromLocation();
      setSelectedCategory(currentCat);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Debounce search input for smoother client-side filtering
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!includeShorts && selectedCategory === 'shorts') {
      setSelectedCategory('all');
    }
  }, [includeShorts, selectedCategory]);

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
    if (settledQuery.length < 2 || searchQuery.trim() !== settledQuery) {
      if (!settledQuery) lastSearchEvent.current = '';
      return;
    }
    const searchKey = `${settledQuery}:${filteredVideos.length}`;
    if (lastSearchEvent.current === searchKey) return;
    lastSearchEvent.current = searchKey;
    captureEvent('search_performed', {
      search_surface: 'video_grid',
      search_query: cleanAnalyticsText(settledQuery, 80),
      result_count: filteredVideos.length,
      search_settle_ms: 700,
      content_type: 'video',
    });
    if (filteredVideos.length === 0) {
      captureEvent('search_no_results', {
        search_surface: 'video_grid',
        search_query: cleanAnalyticsText(settledQuery, 80),
        search_settle_ms: 700,
        content_type: 'video',
      });
    }
  }, [debouncedSearchQuery, searchQuery, filteredVideos.length]);

  return (
    <div className="space-y-6" data-video-grid translate={hydrated ? undefined : 'no'}>
      {showFilters && (
        <div className="flex flex-col gap-6 pb-6 border-b border-neutral-800">
          {/* Top Row: Categories */}
          <div className="flex flex-wrap gap-2">
            {visibleCategories.map(cat => (
              <button
                key={cat.id}
                onClick={() => handleCategorySelect(cat.id)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-neutral-800 text-neutral-400 border border-neutral-800 hover:border-neutral-600 hover:text-white'
                }`}
              >
                {cat.name} ({categoryCounts[cat.id] ?? 0})
              </button>
            ))}
            {hideShortsByDefault && shortsCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  const nextValue = !includeShorts;
                  setIncludeShorts(nextValue);
                  captureEvent('filter_changed', {
                    filter_type: 'include_shorts',
                    filter_value: nextValue ? 'show' : 'hide',
                  });
                }}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all border ${
                  includeShorts
                    ? 'bg-sky-600 text-white border-sky-500'
                    : 'bg-neutral-900 text-neutral-300 border-neutral-700 hover:text-white hover:border-sky-500/60'
                }`}
              >
                {includeShorts ? `Hide Shorts (${shortsCount})` : `Show Shorts (${shortsCount})`}
              </button>
            )}
          </div>

          {/* Bottom Row: Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-wrap">
              {/* Search Input */}
              <div className="relative">
                <input
                  type="text"
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                  placeholder="Search title or description..."
                  className="w-72 max-w-[80vw] bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-500 py-2 pl-4 pr-20 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                />
                {searchInput && (
                  <button
                    type="button"
                  onClick={() => {
                    setSearchInput('');
                    setSearchQuery('');
                    captureEvent('search_cleared', {
                      content_type: 'video',
                    });
                  }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 text-xs rounded-md bg-neutral-800 border border-neutral-700 text-neutral-300 hover:text-white hover:border-neutral-600"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Sort Dropdown */}
              <div className="relative group">
                <select
                  value={sortBy}
                  onChange={e => {
                    setSortBy(e.target.value);
                    captureEvent('filter_changed', {
                      filter_type: 'video_sort',
                      filter_value: e.target.value,
                    });
                  }}
                  className="appearance-none bg-neutral-900 border border-neutral-800 text-neutral-300 py-2 pl-4 pr-10 rounded-lg text-sm focus:outline-none focus:border-blue-500 cursor-pointer hover:text-white"
                >
                  {SORT_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name}
                    </option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-neutral-500">
                  <SortDesc size={14} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {DURATION_FILTERS.map(filter => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => {
                    setDurationFilter(filter.id);
                    captureEvent('filter_changed', {
                      filter_type: 'video_duration',
                      filter_value: filter.id,
                    });
                  }}
                  className={`px-3 py-2 rounded-lg text-sm border transition-colors ${
                    durationFilter === filter.id
                      ? 'bg-[#3b82f6] border-[#3b82f6] text-white'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:text-white hover:border-neutral-600'
                  }`}
                >
                  {filter.name}
                </button>
              ))}
            </div>

            <div className="text-xs text-neutral-500 text-right">
            </div>

            <div className="text-xs text-neutral-500 text-right">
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
          </div>
        </div>
      )}

      {filteredVideos.length === 0 ? (
        <div className="text-center py-16 bg-neutral-900/30 rounded-xl border border-neutral-800 border-dashed">
          <Filter className="w-12 h-12 text-neutral-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No videos found</h3>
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
            const categoryStyle = CATEGORY_BADGE_STYLES[primaryCategory] || 'bg-neutral-800 text-white';
            const isLive = Boolean(video.is_live);

            return (
              <a
                key={video.id}
                href={`/video/${video.id}/`}
                onClick={() => {
                  if (searchQuery) {
                    captureEvent('search_result_click', {
                      search_query: cleanAnalyticsText(searchQuery, 80),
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
                <div className="aspect-video relative overflow-hidden bg-neutral-950">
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
                          ? 'bg-red-500/90 text-white border border-red-400/60'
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
                  <h3 className="text-base font-bold text-white line-clamp-2 leading-snug group-hover:text-blue-400 transition-colors mb-2">
                    {video.title}
                  </h3>
                  <div className="flex items-center justify-between text-xs text-neutral-500">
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
          {isPaginated && filteredVideos.length > pagedVideos.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={isLoadingMore}
                className="px-8 py-3 rounded-full text-sm font-semibold transition-all bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoadingMore
                  ? 'Loading videos…'
                  : `Load more videos (${filteredVideos.length - pagedVideos.length} remaining)`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
