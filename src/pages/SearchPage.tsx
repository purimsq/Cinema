import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Flame, Loader2, RotateCcw } from 'lucide-react';
import { DiscoverFilters, MediaItem, WatchProgress } from '../types/cinema';
import { tmdb } from '../services/tmdb';
import { MediaCard } from '../components/MediaCard';
import { FilterBar } from '../components/FilterBar';
import { useCinemaStore } from '../store/useCinemaStore';
import {
  DEFAULT_FILTERS,
  hasActiveFilters,
  matchesFilters,
  parseFiltersFromParams,
  parseSearchIntent,
  serializeFiltersToParams,
  sortMediaItems,
} from '../utils/genres';

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const urlFilters = useMemo(() => parseFiltersFromParams(searchParams), [searchParams]);

  const { watchHistory } = useCinemaStore();

  const [rawResults, setRawResults] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [suggestions, setSuggestions] = useState<MediaItem[]>([]);

  const progressMap = useMemo(() => {
    const map: Record<number, WatchProgress> = {};
    watchHistory.forEach((p) => {
      if (!map[p.mediaId]) map[p.mediaId] = p;
    });
    return map;
  }, [watchHistory]);

  // Load default trending suggestions (released only)
  useEffect(() => {
    tmdb.getWeeklyTrending().then((data) => {
      setSuggestions(data);
    });
  }, []);

  const filtersActive = hasActiveFilters(urlFilters);
  const hasQuery = urlQuery.trim().length > 0;
  const isFilteringOrSearching = hasQuery || filtersActive;

  const searchIntent = useMemo(() => parseSearchIntent(urlQuery), [urlQuery]);

  // Combine inferred genre/category intent with any explicit FilterBar filters
  const effectiveIntentFilters = useMemo<DiscoverFilters>(() => {
    if (!searchIntent.hasIntent) return urlFilters;
    return {
      contentType:
        urlFilters.contentType !== 'all'
          ? urlFilters.contentType
          : searchIntent.inferredFilters.contentType,
      genres: Array.from(
        new Set([...searchIntent.inferredFilters.genres, ...urlFilters.genres])
      ),
      status:
        urlFilters.status !== 'all' ? urlFilters.status : searchIntent.inferredFilters.status,
      sortBy: urlFilters.sortBy,
      year: urlFilters.year || searchIntent.inferredFilters.year,
      minRating: urlFilters.minRating,
    };
  }, [searchIntent, urlFilters]);

  const effectiveFiltersKey = useMemo(
    () => JSON.stringify(effectiveIntentFilters),
    [effectiveIntentFilters]
  );

  // Helper to update URL cleanly without creating history entries per keystroke/click
  const updateUrl = useCallback(
    (nextQuery: string, nextFilters: DiscoverFilters) => {
      const nextParams = serializeFiltersToParams(nextQuery, nextFilters);
      setSearchParams(nextParams, { replace: true });
    },
    [setSearchParams]
  );

  const handleFiltersChange = (nextFilters: DiscoverFilters) => {
    updateUrl(urlQuery, nextFilters);
  };

  const handleResetAll = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  // Serialize filter key for dependency array
  const filtersKey = useMemo(() => JSON.stringify(urlFilters), [urlFilters]);

  // Fetch initial page whenever query or filters change
  useEffect(() => {
    if (!isFilteringOrSearching) {
      setRawResults([]);
      setPage(1);
      setHasMore(false);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setPage(1);

    const timer = setTimeout(async () => {
      try {
        if (hasQuery && searchIntent.isPureIntent) {
          // Smart hybrid mode: query matches a genre/category (e.g. "k-drama", "sci-fi", "action comedy").
          // Fetch full category catalog via Discover + literal title search in parallel.
          const qNorm = urlQuery
            .toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

          const [discoverRes, titleRes] = await Promise.all([
            tmdb.discover(effectiveIntentFilters, 1),
            tmdb.searchMulti(urlQuery.trim(), 1),
          ]);
          if (cancelled) return;

          // Keep notable exact or strong prefix movie/series title matches right at the top
          const exactTitleHits = titleRes.results
            .filter((item) => {
              if (!matchesFilters(item, urlFilters)) return false;
              const tNorm = (item.title || '')
                .toLowerCase()
                .replace(/[^\w\s]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
              const isExactOrPrefix =
                tNorm === qNorm ||
                tNorm.startsWith(`${qNorm} `) ||
                (item.originalTitle || '').toLowerCase().trim() === qNorm;
              return isExactOrPrefix && (item.voteAverage > 0 || (item.voteCount || 0) >= 5);
            })
            .sort((a, b) => (b.voteCount || 0) - (a.voteCount || 0))
            .slice(0, 3);

          const merged = [...exactTitleHits, ...discoverRes.results];
          const deduped = Array.from(
            new Map(merged.map((m) => [`${m.mediaType}-${m.id}`, m])).values()
          );

          if (!cancelled) {
            setRawResults(deduped);
            setPage(1);
            setHasMore(discoverRes.hasMore);
          }
        } else if (hasQuery) {
          // Standard title/person search (with smart Discover fallback if query had intent & returned few literal hits)
          let collected: MediaItem[] = [];
          let currentPage = 1;
          let more = false;
          const maxAutoPages = filtersActive ? 3 : 1;

          while (currentPage <= maxAutoPages) {
            const res = await tmdb.searchMulti(urlQuery.trim(), currentPage);
            if (cancelled) return;
            collected = [...collected, ...res.results];
            more = res.hasMore;
            const filteredCount = collected.filter((m) => matchesFilters(m, urlFilters)).length;
            if (!more || filteredCount >= 12) break;
            currentPage++;
          }

          if (searchIntent.hasIntent && collected.length < 4) {
            const discoverFallback = await tmdb.discover(effectiveIntentFilters, 1);
            if (cancelled) return;
            collected = [...collected, ...discoverFallback.results];
            more = more || discoverFallback.hasMore;
          }

          const deduped = Array.from(
            new Map(collected.map((m) => [`${m.mediaType}-${m.id}`, m])).values()
          );
          if (!cancelled) {
            setRawResults(deduped);
            setPage(currentPage);
            setHasMore(more);
          }
        } else {
          // Pure Discover mode (no search text, filters active!)
          const res = await tmdb.discover(urlFilters, 1);
          if (!cancelled) {
            setRawResults(res.results);
            setPage(1);
            setHasMore(res.hasMore);
          }
        }
      } catch (err) {
        console.error('[SearchPage] Error loading results:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, hasQuery ? 250 : 60);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    urlQuery,
    filtersKey,
    effectiveFiltersKey,
    isFilteringOrSearching,
    hasQuery,
    filtersActive,
    searchIntent.isPureIntent,
    searchIntent.hasIntent,
  ]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    try {
      const res =
        hasQuery && searchIntent.isPureIntent
          ? await tmdb.discover(effectiveIntentFilters, nextPage)
          : hasQuery
          ? await tmdb.searchMulti(urlQuery.trim(), nextPage)
          : await tmdb.discover(urlFilters, nextPage);

      setRawResults((prev) => {
        const merged = [...prev, ...res.results];
        return Array.from(
          new Map(merged.map((m) => [`${m.mediaType}-${m.id}`, m])).values()
        );
      });
      setPage(nextPage);
      setHasMore(res.hasMore);
    } catch (err) {
      console.error('[SearchPage] Load more error:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  const displayedResults = useMemo(() => {
    if (hasQuery) {
      return sortMediaItems(
        rawResults.filter((item) => matchesFilters(item, urlFilters)),
        urlFilters.sortBy
      );
    }
    return rawResults;
  }, [rawResults, hasQuery, urlFilters]);

  return (
    <div className="max-w-7xl mx-auto px-6 sm:px-12 pt-24 pb-16 min-h-[85vh] animate-fade-in font-sans space-y-5">
      {/* Header + Minimalist Filter Trigger (uses Navbar's single search bar) */}
      <div className="flex items-end justify-between gap-4 border-b border-white/5 pb-3 relative z-30">
        <div>
          <p className="text-[11px] text-red-500 font-mono uppercase tracking-widest font-bold">
            {hasQuery ? 'Search Results' : filtersActive ? 'Filtered Catalog' : 'Discover'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <span>{hasQuery ? `“${urlQuery}”` : 'Browse & Search'}</span>
            {isFilteringOrSearching && !loading && (
              <span className="text-xs font-mono text-zinc-400 font-normal">
                ({displayedResults.length}{hasMore ? '+' : ''})
              </span>
            )}
          </h1>
          {hasQuery && searchIntent.isPureIntent && searchIntent.labels.length > 0 && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
              <span>Smart match:</span>
              {searchIntent.labels.map((lbl) => (
                <span
                  key={lbl}
                  className="px-2 py-0.5 rounded-full bg-red-600/15 border border-red-500/35 text-red-300 font-medium"
                >
                  {lbl}
                </span>
              ))}
              <span>+ matching titles</span>
            </div>
          )}
        </div>

        <FilterBar
          filters={urlFilters}
          onChange={handleFiltersChange}
          align="right"
        />
      </div>

      {/* Results / Loading / Empty / Suggestions */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[2/3] w-full rounded-2xl bg-zinc-900/60 animate-pulse border border-white/5 flex flex-col justify-end p-3"
            >
              <div className="h-3 w-3/4 bg-zinc-800 rounded mb-1.5" />
              <div className="h-2 w-1/2 bg-zinc-800/60 rounded" />
            </div>
          ))}
        </div>
      ) : isFilteringOrSearching ? (
        displayedResults.length > 0 ? (
          <div className="space-y-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {displayedResults.map((item) => (
                <MediaCard
                  key={`${item.mediaType}-${item.id}`}
                  media={item}
                  progress={progressMap[item.id]}
                />
              ))}
            </div>

            {hasMore && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="px-7 py-2.5 rounded-full bg-zinc-900 hover:bg-red-600 border border-white/15 hover:border-red-500 text-white text-xs font-bold flex items-center gap-2 transition cursor-pointer disabled:opacity-60"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Loading more...</span>
                    </>
                  ) : (
                    <span>Load More Titles</span>
                  )}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="py-20 text-center space-y-3 rounded-2xl frosted-glass border border-white/10">
            <Search className="w-12 h-12 text-zinc-600 mx-auto" />
            <p className="text-lg font-bold text-zinc-200">
              No matches found{hasQuery ? ` for “${urlQuery}”` : ''}
            </p>
            <p className="text-xs text-zinc-500 max-w-md mx-auto">
              Try removing one of your selected genres, changing the category/year filter, or clearing your search.
            </p>
            <button
              type="button"
              onClick={handleResetAll}
              className="mt-2 px-5 py-2 rounded-full btn-cinema-red text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Search &amp; Filters</span>
            </button>
          </div>
        )
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-zinc-300">
            <Flame className="w-4 h-4 text-red-500" />
            <span>Popular &amp; Trending Right Now</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {suggestions.map((item) => (
              <MediaCard
                key={`${item.mediaType}-${item.id}`}
                media={item}
                progress={progressMap[item.id]}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchPage;
