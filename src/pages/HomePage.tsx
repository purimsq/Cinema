import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Film, Tv, Flame, Sparkles, Calendar, Loader2, RotateCcw } from 'lucide-react';
import { DiscoverContentType, DiscoverFilters, MediaItem, WatchProgress } from '../types/cinema';
import { useCinemaStore } from '../store/useCinemaStore';
import { tmdb } from '../services/tmdb';
import { PopcornHero } from '../components/PopcornHero';
import { Top10Row } from '../components/Top10Row';
import { NetworkFilterRow } from '../components/NetworkFilterRow';
import { WidescreenSeriesRow } from '../components/WidescreenSeriesRow';
import { GenreGrid } from '../components/GenreGrid';
import { MediaRow } from '../components/MediaRow';
import { MediaCard } from '../components/MediaCard';
import { FilterBar } from '../components/FilterBar';
import {
  DEFAULT_FILTERS,
  genreNameToKey,
  hasActiveFilters,
} from '../utils/genres';

interface HomePageProps {
  onOpenModal: (item: MediaItem) => void;
  activeCategory: 'home' | 'movies' | 'series' | 'trending' | 'mylist';
  filters: DiscoverFilters;
  onFiltersChange: (next: DiscoverFilters) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onOpenModal,
  activeCategory,
  filters,
  onFiltersChange,
}) => {
  const navigate = useNavigate();
  const { watchHistory, watchlist } = useCinemaStore();
  const setFilters = onFiltersChange;

  const [trending, setTrending] = useState<MediaItem[]>([]);
  const [movies, setMovies] = useState<MediaItem[]>([]);
  const [topRatedMovies, setTopRatedMovies] = useState<MediaItem[]>([]);
  const [tvShows, setTvShows] = useState<MediaItem[]>([]);
  const [topRatedSeries, setTopRatedSeries] = useState<MediaItem[]>([]);
  const [anime, setAnime] = useState<MediaItem[]>([]);
  const [kdramas, setKdramas] = useState<MediaItem[]>([]);
  const [upcoming, setUpcoming] = useState<MediaItem[]>([]);

  // Live Discover Filter state (Netflix-grade multi-genre & type filtering)
  const [discoverResults, setDiscoverResults] = useState<MediaItem[]>([]);
  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [discoverLoadingMore, setDiscoverLoadingMore] = useState(false);
  const [discoverPage, setDiscoverPage] = useState(1);
  const [discoverHasMore, setDiscoverHasMore] = useState(false);

  // Load curated rows (all watchable rows strictly exclude Coming Soon)
  useEffect(() => {
    let isMounted = true;

    Promise.all([
      tmdb.getDailyTrending(),
      tmdb.getPopularMovies(),
      tmdb.getTopRatedMovies(),
      tmdb.getPopularSeries(),
      tmdb.getTopRatedSeries(),
      tmdb.getAnime(),
      tmdb.getKDramas(),
      tmdb.getUpcoming('all'),
    ]).then(
      ([
        trendData,
        movieData,
        topMovieData,
        tvData,
        topTvData,
        animeData,
        kdramaData,
        upcomingData,
      ]) => {
        if (isMounted) {
          setTrending(trendData);
          setMovies(movieData);
          setTopRatedMovies(topMovieData);
          setTvShows(tvData);
          setTopRatedSeries(topTvData);
          setAnime(animeData);
          setKdramas(kdramaData);
          setUpcoming(upcomingData);
        }
      }
    );

    return () => {
      isMounted = false;
    };
  }, []);

  // Effective filters scoped by current route (e.g. /movies defaults to movies unless user chooses animation)
  const allowedTypes: DiscoverContentType[] | undefined = useMemo(() => {
    if (activeCategory === 'movies') return ['all', 'movie', 'animation'];
    if (activeCategory === 'series') return ['all', 'tv', 'animation', 'anime', 'kdrama'];
    return undefined;
  }, [activeCategory]);

  const effectiveFilters: DiscoverFilters = useMemo(() => {
    if (activeCategory === 'movies' && filters.contentType === 'all') {
      return { ...filters, contentType: 'movie' };
    }
    if (activeCategory === 'series' && filters.contentType === 'all') {
      return { ...filters, contentType: 'tv' };
    }
    return filters;
  }, [activeCategory, filters]);

  const isFiltering = hasActiveFilters(filters);
  const filtersKey = useMemo(() => JSON.stringify(effectiveFilters), [effectiveFilters]);

  // Query real TMDB Discover API whenever filters become active
  useEffect(() => {
    if (!isFiltering) {
      setDiscoverResults([]);
      setDiscoverPage(1);
      setDiscoverHasMore(false);
      setDiscoverLoading(false);
      return;
    }

    let cancelled = false;
    setDiscoverLoading(true);
    setDiscoverPage(1);

    tmdb
      .discover(effectiveFilters, 1)
      .then((res) => {
        if (!cancelled) {
          setDiscoverResults(res.results);
          setDiscoverHasMore(res.hasMore);
        }
      })
      .finally(() => {
        if (!cancelled) setDiscoverLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isFiltering, filtersKey]);

  const handleLoadMoreDiscover = async () => {
    if (discoverLoadingMore || !discoverHasMore) return;
    setDiscoverLoadingMore(true);
    const nextPage = discoverPage + 1;
    try {
      const res = await tmdb.discover(effectiveFilters, nextPage);
      setDiscoverResults((prev) => {
        const merged = [...prev, ...res.results];
        return Array.from(
          new Map(merged.map((m) => [`${m.mediaType}-${m.id}`, m])).values()
        );
      });
      setDiscoverPage(nextPage);
      setDiscoverHasMore(res.hasMore);
    } finally {
      setDiscoverLoadingMore(false);
    }
  };

  // Progress Map (keep most recently updated entry per mediaId)
  const progressMap = useMemo(() => {
    const map: Record<number, WatchProgress> = {};
    watchHistory.forEach((item) => {
      if (!map[item.mediaId]) {
        map[item.mediaId] = item;
      }
    });
    return map;
  }, [watchHistory]);

  // Continue Watching Media Items (Title + cover + last season/episode, no timer)
  const continueWatchingItems = useMemo<MediaItem[]>(() => {
    const allKnown = [
      ...trending,
      ...movies,
      ...topRatedMovies,
      ...tvShows,
      ...topRatedSeries,
      ...anime,
      ...kdramas,
      ...watchlist,
    ];
    const seenIds = new Set<number>();
    const validHistory = watchHistory.filter((progress) => {
      if (!progress?.mediaId || seenIds.has(progress.mediaId)) return false;
      seenIds.add(progress.mediaId);
      return true;
    });

    return validHistory.map((progress) => {
      const match = allKnown.find((m) => m.id === progress.mediaId);
      if (match) return match;
      return {
        id: progress.mediaId,
        title: progress.title,
        overview: 'Recently watched on Cinema.',
        posterPath: progress.posterPath,
        backdropPath: progress.backdropPath,
        mediaType: progress.mediaType,
        releaseDate: '',
        voteAverage: 8.5,
        genres: ['Recently Watched'],
      };
    });
  }, [watchHistory, trending, movies, topRatedMovies, tvShows, topRatedSeries, anime, kdramas, watchlist]);

  // Open Cinema's Title Detail page (pre-selected to saved season & episode for series) without auto-launching the iframe
  const handleSelectContinueWatching = (item: MediaItem) => {
    const progress = progressMap[item.id];
    const basePath = `/title/${item.mediaType || 'movie'}/${item.id}`;
    if (item.mediaType !== 'movie' && progress) {
      const seasonNum = progress.season || 1;
      const epNum = progress.episode || 1;
      navigate(`${basePath}?season=${seasonNum}&episode=${epNum}`);
    } else {
      navigate(basePath);
    }
  };

  const applyPresetFilter = (next: DiscoverFilters) => {
    setFilters(next);
    setTimeout(() => {
      if (activeCategory === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.getElementById('cinema-filter-bar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
  };

  const handleSelectGenreTile = (genreName: string) => {
    const key = genreNameToKey(genreName);
    setFilters({
      ...filters,
      genres: filters.genres.includes(key) ? filters.genres : [...filters.genres, key],
    });
    setTimeout(() => {
      if (activeCategory === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.getElementById('cinema-filter-bar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
  };

  const filteredUpcoming = useMemo(() => {
    if (activeCategory === 'movies') return upcoming.filter((u) => u.mediaType === 'movie');
    if (activeCategory === 'series') return upcoming.filter((u) => u.mediaType !== 'movie');
    return upcoming;
  }, [upcoming, activeCategory]);

  return (
    <div className="animate-fade-in">
      {/* 1. Popcorn Hero Carousel (Home Only, hidden while filtering so results show cleanly at the top) */}
      {activeCategory === 'home' && !isFiltering && <PopcornHero onOpenDetails={onOpenModal} />}

      {/* Category Header when navigating to Movies, Series, or Trending */}
      {activeCategory !== 'home' && (
        <div
          id="cinema-filter-bar"
          className="pt-20 pb-3 max-w-7xl mx-auto px-6 sm:px-12 flex items-center justify-between gap-4 border-b border-white/5 animate-fade-in relative z-30 scroll-mt-20"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl btn-cinema-red text-white shadow-md">
              {activeCategory === 'movies' && <Film className="w-5 h-5" />}
              {activeCategory === 'series' && <Tv className="w-5 h-5" />}
              {activeCategory === 'trending' && <Flame className="w-5 h-5" />}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-white tracking-tight capitalize font-sans">
                {activeCategory === 'movies' && 'Movies & Blockbusters'}
                {activeCategory === 'series' && 'TV Series, Anime & K-Drama'}
                {activeCategory === 'trending' && 'Top 10 & Trending'}
              </h1>
              <p className="text-[11px] text-zinc-400">
                {activeCategory === 'movies' && 'Browse cinema, animation, and upcoming movie releases'}
                {activeCategory === 'series' && 'Filter complete series, anime, and K-dramas by genre, year, or rating'}
                {activeCategory === 'trending' && 'Most watched released movies and series worldwide'}
              </p>
            </div>
          </div>

          <FilterBar
            filters={filters}
            onChange={setFilters}
            allowedTypes={allowedTypes}
            align="right"
          />
        </div>
      )}

      {/* Live Multi-Filter Discover Grid when any pill/filter is active */}
      {isFiltering ? (
        <div
          className={`max-w-7xl mx-auto px-6 sm:px-12 ${
            activeCategory === 'home' ? 'pt-24 pb-6' : 'py-4'
          } space-y-6 animate-fade-in min-h-[50vh]`}
        >
          <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-red-500" />
              <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                {filters.status === 'upcoming' ? 'Coming Soon' : 'Filtered Results'}
              </h2>
              {!discoverLoading && (
                <span className="text-[11px] text-zinc-400 font-mono">
                  ({discoverResults.length}{discoverHasMore ? '+' : ''})
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="px-3 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 hover:text-white transition flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Back to Curated Rows</span>
            </button>
          </div>

          {discoverLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {Array.from({ length: 12 }).map((_, idx) => (
                <div
                  key={idx}
                  className="aspect-[2/3] w-full rounded-xl bg-zinc-900/60 animate-pulse border border-white/5"
                />
              ))}
            </div>
          ) : discoverResults.length > 0 ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {discoverResults.map((item) => (
                  <MediaCard
                    key={`${item.mediaType}-${item.id}`}
                    media={item}
                    progress={progressMap[item.id]}
                    onSelect={onOpenModal}
                  />
                ))}
              </div>

              {discoverHasMore && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={handleLoadMoreDiscover}
                    disabled={discoverLoadingMore}
                    className="px-7 py-2.5 rounded-full bg-zinc-900 hover:bg-red-600 border border-white/15 hover:border-red-500 text-white text-xs font-bold flex items-center gap-2 transition cursor-pointer disabled:opacity-60"
                  >
                    {discoverLoadingMore ? (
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
            </>
          ) : (
            <div className="py-16 text-center rounded-2xl frosted-glass border border-white/10 space-y-2">
              <p className="text-base font-bold text-zinc-200">No titles match these filters</p>
              <p className="text-xs text-zinc-500">
                Try removing a genre or switching the year, rating, or release status filter.
              </p>
              <button
                type="button"
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="mt-2 px-5 py-2 rounded-full btn-cinema-red text-white text-xs font-bold cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Curated Netflix-Style Rows (Default View) */
        <div className="space-y-2 pt-1">
          {/* Continue Watching */}
          {continueWatchingItems.length > 0 && activeCategory === 'home' && (
            <MediaRow
              title="Continue Watching"
              items={continueWatchingItems}
              progressMap={progressMap}
              icon={<Clock className="w-4 h-4 text-red-500" />}
              onSelect={handleSelectContinueWatching}
            />
          )}

          {/* Top 10 This Week (Released only) */}
          {(activeCategory === 'home' || activeCategory === 'trending') && (
            <Top10Row onSelectMedia={onOpenModal} onViewAll={() => navigate('/trending')} />
          )}

          {/* Popular Movies */}
          {(activeCategory === 'home' || activeCategory === 'movies') && (
            <MediaRow
              title="Popular Movies"
              items={movies}
              progressMap={progressMap}
              icon={<Film className="w-4 h-4 text-red-500" />}
              onSelect={onOpenModal}
              onViewAll={() => navigate('/movies')}
            />
          )}

          {/* Popular Series in Landscape Widescreen */}
          {(activeCategory === 'home' || activeCategory === 'series') && (
            <WidescreenSeriesRow onSelectMedia={onOpenModal} onViewAll={() => navigate('/series')} />
          )}

          {/* Anime Hits */}
          {(activeCategory === 'home' || activeCategory === 'series') && anime.length > 0 && (
            <MediaRow
              title="Anime Hits"
              items={anime}
              progressMap={progressMap}
              icon={<Sparkles className="w-4 h-4 text-rose-400" />}
              onSelect={onOpenModal}
              onViewAll={() => applyPresetFilter({ ...DEFAULT_FILTERS, contentType: 'anime' })}
            />
          )}

          {/* Trending K-Dramas */}
          {(activeCategory === 'home' || activeCategory === 'series') && kdramas.length > 0 && (
            <MediaRow
              title="Trending K-Dramas"
              items={kdramas}
              progressMap={progressMap}
              icon={<Tv className="w-4 h-4 text-pink-400" />}
              onSelect={onOpenModal}
              onViewAll={() => applyPresetFilter({ ...DEFAULT_FILTERS, contentType: 'kdrama' })}
            />
          )}

          {/* Coming Soon (Unreleased future titles with date badges & Watch Now disabled) */}
          {filteredUpcoming.length > 0 && (
            <MediaRow
              title="Coming Soon"
              items={filteredUpcoming}
              progressMap={progressMap}
              icon={<Calendar className="w-4 h-4 text-amber-400" />}
              onSelect={onOpenModal}
              onViewAll={() => applyPresetFilter({ ...DEFAULT_FILTERS, status: 'upcoming' })}
            />
          )}

          {/* Top Rated Movies */}
          {(activeCategory === 'home' || activeCategory === 'movies') && (
            <MediaRow
              title="Top Rated Movies"
              items={topRatedMovies}
              progressMap={progressMap}
              icon={<Flame className="w-4 h-4 text-amber-400" />}
              onSelect={onOpenModal}
              onViewAll={() =>
                applyPresetFilter({ ...DEFAULT_FILTERS, contentType: 'movie', sortBy: 'vote_average.desc' })
              }
            />
          )}

          {/* Top Rated Series */}
          {(activeCategory === 'home' || activeCategory === 'series') && (
            <MediaRow
              title="Top Rated Series"
              items={topRatedSeries}
              progressMap={progressMap}
              icon={<Tv className="w-4 h-4 text-red-500" />}
              onSelect={onOpenModal}
              onViewAll={() =>
                applyPresetFilter({ ...DEFAULT_FILTERS, contentType: 'tv', sortBy: 'vote_average.desc' })
              }
            />
          )}

          {/* Trending on Networks Filter Row */}
          {(activeCategory === 'home' || activeCategory === 'series') && (
            <NetworkFilterRow onSelectMedia={onOpenModal} onViewAll={() => navigate('/series')} />
          )}

          {/* Browse by Genre Tiles (triggers real TMDB multi-genre discovery!) */}
          {activeCategory === 'home' && <GenreGrid onSelectGenre={handleSelectGenreTile} />}

          {/* Pick For Me CTA Banner (leads directly to /pick) */}
          {activeCategory === 'home' && (
            <section className="max-w-7xl mx-auto px-6 sm:px-12 pb-6">
              <div className="rounded-2xl bg-[#0c0c14] border border-white/10 px-6 py-7 sm:px-10 sm:py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="space-y-1.5 max-w-xl">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-red-500">
                    Smart Matcher
                  </p>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                    Not sure what to watch next?
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                    Tell Cinema your mood, genre, and runtime — get tailored movie, series, anime, or K-drama picks right away.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/pick')}
                  className="px-6 py-3 rounded-full btn-cinema-red text-white text-xs sm:text-sm font-bold shrink-0 transition hover:scale-[1.03] active:scale-95 cursor-pointer self-start sm:self-center"
                >
                  Pick For Me
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
