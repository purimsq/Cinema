import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Film, Tv, Flame, X } from 'lucide-react';
import { MediaItem, WatchProgress } from '../types/cinema';
import { useCinemaStore } from '../store/useCinemaStore';
import { tmdb } from '../services/tmdb';
import { streamResolver } from '../services/streamResolver';
import { PopcornHero } from '../components/PopcornHero';
import { Top10Row } from '../components/Top10Row';
import { NetworkFilterRow } from '../components/NetworkFilterRow';
import { WidescreenSeriesRow } from '../components/WidescreenSeriesRow';
import { GenreGrid } from '../components/GenreGrid';
import { SurpriseMeBanner } from '../components/SurpriseMeBanner';
import { MediaRow } from '../components/MediaRow';
import { MediaCard } from '../components/MediaCard';

interface HomePageProps {
  onOpenModal: (item: MediaItem) => void;
  activeCategory: 'home' | 'movies' | 'series' | 'trending' | 'mylist';
}

export const HomePage: React.FC<HomePageProps> = ({ onOpenModal, activeCategory }) => {
  const navigate = useNavigate();
  const { watchHistory, watchlist, openPlayer, settings } = useCinemaStore();

  const [trending, setTrending] = useState<MediaItem[]>([]);
  const [movies, setMovies] = useState<MediaItem[]>([]);
  const [tvShows, setTvShows] = useState<MediaItem[]>([]);
  const [anime, setAnime] = useState<MediaItem[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);

  // Load content
  useEffect(() => {
    let isMounted = true;

    Promise.all([
      tmdb.getDailyTrending(),
      tmdb.getPopularMovies(),
      tmdb.getPopularSeries(),
      tmdb.getAnime(),
    ]).then(([trendData, movieData, tvData, animeData]) => {
      if (isMounted) {
        setTrending(trendData);
        setMovies(movieData);
        setTvShows(tvData);
        setAnime(animeData);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // Progress Map
  const progressMap = useMemo(() => {
    const map: Record<number, WatchProgress> = {};
    watchHistory.forEach((item) => {
      map[item.mediaId] = item;
    });
    return map;
  }, [watchHistory]);

  // Continue Watching Media Items (Filters out finished items >= 90% watched or < 10s)
  const continueWatchingItems = useMemo<MediaItem[]>(() => {
    const allKnown = [...trending, ...movies, ...tvShows, ...anime, ...watchlist];
    const validHistory = watchHistory.filter(
      (progress) => progress.duration > 0 && progress.currentTime < progress.duration * 0.90 && progress.currentTime > 10
    );

    return validHistory.map((progress) => {
      const match = allKnown.find((m) => m.id === progress.mediaId);
      if (match) return match;
      return {
        id: progress.mediaId,
        title: progress.title,
        overview: 'Resume watching where you left off.',
        posterPath: progress.posterPath,
        backdropPath: progress.backdropPath,
        mediaType: progress.mediaType,
        releaseDate: '',
        voteAverage: 8.5,
        genres: ['Recently Watched'],
      };
    });
  }, [watchHistory, trending, movies, tvShows, anime, watchlist]);

  // When user clicks a continue-watching card, directly resume from saved timestamp!
  const handleSelectContinueWatching = async (item: MediaItem) => {
    const progress = progressMap[item.id];
    const epNum = progress?.episode || 1;
    const startTime = progress?.currentTime || 0;
    const resolved = await streamResolver.resolveStreams(item, settings, 1, epNum, startTime);
    openPlayer(
      item,
      progress?.episode
        ? {
            episodeNumber: progress.episode,
            name: `Episode ${progress.episode}`,
            overview: '',
            stillPath: item.posterPath,
            airDate: '',
          }
        : null,
      resolved[0],
      startTime
    );
  };

  // Filter by selected genre
  const genreFilteredItems = useMemo(() => {
    if (!selectedGenre) return [];
    const all = [...trending, ...movies, ...tvShows, ...anime];
    const q = selectedGenre.toLowerCase();
    return all.filter((item) => item.genres.some((g) => g.toLowerCase().includes(q)));
  }, [selectedGenre, trending, movies, tvShows, anime]);

  const handleSelectGenre = (genre: string) => {
    setSelectedGenre(genre);
    setTimeout(() => {
      document.getElementById('genre-results')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  return (
    <div className="animate-fade-in">
      {/* 1. Popcorn Hero Carousel with Segmented Slider (Home Only) */}
      {activeCategory === 'home' && (
        <PopcornHero onOpenDetails={onOpenModal} />
      )}

      {/* Category Header when navigating to Movies, Series, or Trending (Compact) */}
      {activeCategory !== 'home' && (
        <div className="pt-20 pb-3 max-w-7xl mx-auto px-6 sm:px-12 flex items-center justify-between border-b border-white/5 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl btn-cinema-red text-white shadow-md">
              {activeCategory === 'movies' && <Film className="w-5 h-5" />}
              {activeCategory === 'series' && <Tv className="w-5 h-5" />}
              {activeCategory === 'trending' && <Flame className="w-5 h-5" />}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-white tracking-tight capitalize font-sans">
                {activeCategory === 'movies' && 'Movies & Blockbusters'}
                {activeCategory === 'series' && 'TV Series & Anime'}
                {activeCategory === 'trending' && 'Top 10 & Trending'}
              </h1>
              <p className="text-[11px] text-zinc-400">
                {activeCategory === 'movies' && 'Stream award-winning cinema and blockbuster releases in uncompressed 4K'}
                {activeCategory === 'series' && 'Binge-watch complete seasons with episode overviews and auto next'}
                {activeCategory === 'trending' && 'The most watched films and series this week worldwide'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Rows (Compact) */}
      <div className={`space-y-2 ${activeCategory === 'home' ? 'pt-2' : 'pt-2'}`}>
        {/* Continue Watching Section (Clicking immediately resumes from exact timestamp!) */}
        {continueWatchingItems.length > 0 && activeCategory === 'home' && (
          <MediaRow
            title="Continue Watching"
            items={continueWatchingItems}
            progressMap={progressMap}
            icon={<Clock className="w-4 h-4 text-red-500" />}
            onSelect={handleSelectContinueWatching}
          />
        )}

        {/* 2. Top 10 This Week with Giant 3D Rank Numbers */}
        {(activeCategory === 'home' || activeCategory === 'trending') && (
          <Top10Row
            onSelectMedia={onOpenModal}
            onViewAll={() => navigate('/trending')}
          />
        )}

        {/* 3. Popular Movies */}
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

        {/* 4. Popular Series in Landscape Widescreen */}
        {(activeCategory === 'home' || activeCategory === 'series') && (
          <WidescreenSeriesRow
            onSelectMedia={onOpenModal}
            onViewAll={() => navigate('/series')}
          />
        )}

        {/* 5. Top Rated Movies */}
        {(activeCategory === 'home' || activeCategory === 'movies') && (
          <MediaRow
            title="Top Rated Movies"
            items={movies}
            progressMap={progressMap}
            icon={<Flame className="w-4 h-4 text-amber-400" />}
            onSelect={onOpenModal}
            onViewAll={() => navigate('/movies')}
          />
        )}

        {/* 6. Top Rated Series */}
        {(activeCategory === 'home' || activeCategory === 'series') && (
          <MediaRow
            title="Top Rated Series"
            items={tvShows}
            progressMap={progressMap}
            icon={<Tv className="w-4 h-4 text-red-500" />}
            onSelect={onOpenModal}
            onViewAll={() => navigate('/series')}
          />
        )}

        {/* 7. Trending on Networks Filter Row */}
        {(activeCategory === 'home' || activeCategory === 'series') && (
          <NetworkFilterRow
            onSelectMedia={onOpenModal}
            onViewAll={() => navigate('/series')}
          />
        )}

        {/* 8. Browse by Genre 8-Card Grid (Compact) */}
        {activeCategory === 'home' && (
          <GenreGrid onSelectGenre={handleSelectGenre} />
        )}

        {/* Filtered Genre Results Section */}
        {selectedGenre && (
          <div id="genre-results" className="py-4 max-w-7xl mx-auto px-6 sm:px-12 animate-fade-in">
            <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-tight font-sans">
                  Genre: <span className="text-red-500">{selectedGenre}</span>
                </h2>
                <span className="text-[11px] text-zinc-500 font-mono">({genreFilteredItems.length} titles)</span>
              </div>
              <button
                onClick={() => setSelectedGenre(null)}
                className="px-3 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 hover:text-white transition flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Clear Filter
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5">
              {genreFilteredItems.map((item) => (
                <MediaCard key={item.id} media={item} progress={progressMap[item.id]} onSelect={onOpenModal} />
              ))}
            </div>
          </div>
        )}

        {/* 9. "Can't Decide What to Watch?" Surprise Me Banner (Compact) */}
        {activeCategory === 'home' && (
          <SurpriseMeBanner onSurpriseMe={onOpenModal} />
        )}
      </div>
    </div>
  );
};
