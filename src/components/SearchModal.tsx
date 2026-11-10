import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Loader2, Film, Link as LinkIcon, Play } from 'lucide-react';
import { MediaItem } from '../types/cinema';
import { tmdb } from '../services/tmdb';
import { useCinemaStore } from '../store/useCinemaStore';
import { MediaCard } from './MediaCard';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectMedia: (item: MediaItem) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose, onSelectMedia }) => {
  const { openPlayer } = useCinemaStore();
  const [tab, setTab] = useState<'search' | 'url'>('search');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MediaItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Custom Stream URL state
  const [customUrl, setCustomUrl] = useState('');
  const [customTitle, setCustomTitle] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setResults([]);
      setCustomUrl('');
      setCustomTitle('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const data = await tmdb.search(query);
        setResults(data);
      } catch (err) {
        console.error(err);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const handlePlayCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;

    const customMedia: MediaItem = {
      id: Date.now(),
      title: customTitle.trim() || 'Custom Stream',
      overview: 'Direct HTTPS video stream playback.',
      posterPath: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=500&q=80',
      backdropPath: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1920&q=80',
      mediaType: 'movie',
      releaseDate: '2026',
      voteAverage: 9.0,
      genres: ['Direct Stream'],
      streamSources: [
        {
          id: `custom-${Date.now()}`,
          name: customTitle.trim() || 'Direct Video Link',
          quality: '1080p',
          url: customUrl.trim(),
          provider: 'Direct',
          isCached: true,
        },
      ],
    };

    openPlayer(customMedia, null, customMedia.streamSources?.[0]);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/85 backdrop-blur-xl overflow-y-auto animate-fade-in">
      <div
        className="w-full max-w-4xl bg-[#0a0a0f] rounded-[32px] overflow-hidden shadow-2xl border border-white/10 p-6 space-y-5 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Switcher Tabs */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab('search')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                tab === 'search'
                  ? 'btn-cinema-red text-white shadow-md'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              Search Library
            </button>

            <button
              onClick={() => setTab('url')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                tab === 'url'
                  ? 'btn-cinema-red text-white shadow-md'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white'
              }`}
            >
              <LinkIcon className="w-3.5 h-3.5" />
              Stream from URL / Magnet
            </button>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tab === 'search' ? (
          <>
            {/* Search Input Bar */}
            <div className="relative flex items-center">
              <Search className="absolute left-4 w-5 h-5 text-zinc-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search millions of movies, anime, TV shows..."
                className="w-full pl-12 pr-12 py-3.5 rounded-full bg-zinc-900 border border-white/10 text-white placeholder-zinc-500 focus:outline-none focus:border-red-600 text-base font-medium shadow-inner"
              />
              {query ? (
                <button
                  onClick={() => setQuery('')}
                  className="absolute right-4 text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              ) : (
                <kbd className="absolute right-4 px-2 py-0.5 text-xs bg-zinc-800 text-zinc-400 rounded-md font-mono">
                  ESC
                </kbd>
              )}
            </div>

            {/* Results Area */}
            <div className="min-h-[300px] max-h-[60vh] overflow-y-auto pr-1">
              {isSearching ? (
                <div className="flex flex-col items-center justify-center h-48 gap-3 text-zinc-400">
                  <Loader2 className="w-8 h-8 animate-spin text-red-600" />
                  <p className="text-sm font-medium">Searching databases...</p>
                </div>
              ) : results.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {results.map((item) => (
                    <MediaCard
                      key={`search-${item.id}`}
                      media={item}
                      onSelect={(selected) => {
                        onSelectMedia(selected);
                        onClose();
                      }}
                    />
                  ))}
                </div>
              ) : query.trim() ? (
                <div className="flex flex-col items-center justify-center h-48 gap-3 text-zinc-500">
                  <Film className="w-10 h-10 opacity-30" />
                  <p className="text-sm">No titles found for &quot;{query}&quot;</p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-48 gap-2 text-zinc-500">
                  <Search className="w-10 h-10 opacity-30" />
                  <p className="text-sm">Type any movie or anime to begin instant search</p>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Stream From URL Tab */
          <form onSubmit={handlePlayCustomUrl} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-300 font-mono">
                Direct Video / Stream URL
              </label>
              <input
                type="url"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="https://example.com/video.mp4 or .m3u8 stream"
                required
                className="w-full px-4 py-3 rounded-2xl bg-zinc-900 border border-white/10 text-white placeholder-zinc-500 text-sm focus:outline-none focus:border-red-600 font-mono"
              />
              <p className="text-[11px] text-zinc-500">
                Supports direct MP4 links, HLS (.m3u8), Cloudflare R2, Google Drive, or private server links.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-300 font-mono">
                Stream Title (Optional)
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. My Movie Night Stream"
                className="w-full px-4 py-3 rounded-2xl bg-zinc-900 border border-white/10 text-white placeholder-zinc-500 text-sm focus:outline-none focus:border-red-600"
              />
            </div>

            <button
              type="submit"
              className="btn-cinema-red text-white font-bold text-sm px-6 py-3 rounded-full flex items-center gap-2 shadow-lg shadow-red-950 transition cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current ml-0.5" />
              Start Streaming
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
