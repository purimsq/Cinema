import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, Film, Tv, Flame, Sparkles } from 'lucide-react';
import { MediaItem } from '../types/cinema';
import { tmdb } from '../services/tmdb';
import { MediaCard } from '../components/MediaCard';
import { useCinemaStore } from '../store/useCinemaStore';

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';
  const { watchHistory } = useCinemaStore();

  const [results, setResults] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'movie' | 'tv'>('all');
  const [suggestions, setSuggestions] = useState<MediaItem[]>([]);

  // Load popular suggestions if no search query
  useEffect(() => {
    tmdb.getWeeklyTrending().then((data) => {
      setSuggestions(data.slice(0, 10));
    });
  }, []);

  // Fetch search results on query change
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await tmdb.search(query.trim());
        setResults(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const filteredResults = results.filter((item) => {
    if (filterType === 'all') return true;
    return item.mediaType === filterType || (filterType === 'tv' && item.mediaType === 'anime');
  });

  return (
    <div className="max-w-7xl mx-auto px-6 sm:px-12 pt-24 pb-16 min-h-[85vh] animate-fade-in font-sans">
      {/* Search Header Bar */}
      <div className="mb-6 space-y-3 border-b border-white/5 pb-4">
        {query.trim() ? (
          <div>
            <p className="text-xs text-zinc-400 font-mono uppercase tracking-wider">Search Results for</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <span>&ldquo;{query}&rdquo;</span>
              <span className="text-xs font-mono text-zinc-500 font-normal">
                ({filteredResults.length} {filteredResults.length === 1 ? 'title' : 'titles'})
              </span>
            </h1>
          </div>
        ) : (
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Browse & Search
            </h1>
            <p className="text-xs text-zinc-400">
              Type in the search bar above to instantly find movies, series, and anime.
            </p>
          </div>
        )}

        {/* Filter Pills */}
        {query.trim() && (
          <div className="flex items-center gap-2 pt-1">
            {(['all', 'movie', 'tv'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                  filterType === type
                    ? 'btn-cinema-red text-white'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-white/5'
                }`}
              >
                {type === 'all' && 'All Results'}
                {type === 'movie' && 'Movies'}
                {type === 'tv' && 'TV Shows & Anime'}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Loading Skeletons */}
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
      ) : query.trim() ? (
        /* Results Grid */
        filteredResults.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {filteredResults.map((item) => (
              <MediaCard
                key={`${item.mediaType}-${item.id}`}
                media={item}
              />
            ))}
          </div>
        ) : (
          <div className="py-20 text-center space-y-3">
            <Search className="w-12 h-12 text-zinc-600 mx-auto" />
            <p className="text-lg font-bold text-zinc-200">No matches found for &ldquo;{query}&rdquo;</p>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              Check your spelling or try searching for another movie, TV show, or actor.
            </p>
          </div>
        )
      ) : (
        /* Suggestions / Trending Searches */
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-zinc-300">
            <Flame className="w-4 h-4 text-red-500" />
            <span>Popular & Trending Right Now</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {suggestions.map((item) => (
              <MediaCard
                key={item.id}
                media={item}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchPage;

