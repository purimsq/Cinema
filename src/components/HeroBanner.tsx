import React from 'react';
import { Play, Info, Bookmark, Star, Sparkles, Volume2 } from 'lucide-react';
import { MediaItem } from '../types/cinema';
import { useCinemaStore } from '../store/useCinemaStore';
import { getImageUrl } from '../services/tmdb';

interface HeroBannerProps {
  media: MediaItem | null;
  onOpenDetails: (item: MediaItem) => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ media, onOpenDetails }) => {
  const { openPlayer, addToWatchlist, removeFromWatchlist, isInWatchlist } = useCinemaStore();

  if (!media) return null;

  const inWatchlist = isInWatchlist(media.id);
  const backdrop = media.backdropPath
    ? getImageUrl(media.backdropPath, 'original')
    : 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1920&q=80';

  const handlePlayNow = () => {
    const stream = media.streamSources?.[0] || null;
    openPlayer(media, null, stream);
  };

  return (
    <div className="relative w-full h-[70vh] min-h-[500px] max-h-[800px] flex items-end">
      {/* Background Backdrop Image */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          src={backdrop}
          alt={media.title}
          className="w-full h-full object-cover object-top scale-105 filter brightness-75 transition-all duration-1000"
        />
        {/* Cinematic Gradient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c10] via-[#0b0c10]/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b0c10] via-[#0b0c10]/60 to-transparent w-full md:w-3/4" />
      </div>

      {/* Hero Content */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 w-full z-10">
        <div className="max-w-2xl space-y-4">
          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
            <span className="px-2.5 py-1 rounded-md bg-rose-600 text-white flex items-center gap-1 shadow-md shadow-rose-950">
              <Sparkles className="w-3 h-3" />
              Featured Pick
            </span>

            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1 font-mono">
              <Star className="w-3 h-3 fill-current text-amber-400" />
              {media.voteAverage}
            </span>

            <span className="text-zinc-300 font-mono">
              {media.releaseDate ? media.releaseDate.slice(0, 4) : '2025'}
            </span>

            <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700 text-[10px] font-bold tracking-wider">
              4K ULTRA HD
            </span>

            <span className="text-zinc-400">•</span>
            <span className="text-zinc-300 capitalize">{media.genres.join(', ')}</span>
          </div>

          {/* Title */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-none drop-shadow-md">
            {media.title}
          </h1>

          {/* Synopsis */}
          <p className="text-sm sm:text-base text-zinc-300 line-clamp-3 leading-relaxed drop-shadow">
            {media.overview}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={handlePlayNow}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-sm flex items-center gap-2.5 shadow-xl shadow-rose-950/50 hover:scale-105 transition transform active:scale-95 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Watch Now
            </button>

            <button
              onClick={() => onOpenDetails(media)}
              className="px-5 py-3 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 text-white font-semibold text-sm flex items-center gap-2 border border-white/10 hover:border-white/20 backdrop-blur-md transition cursor-pointer"
            >
              <Info className="w-4 h-4 text-zinc-400" />
              More Info
            </button>

            <button
              onClick={() => (inWatchlist ? removeFromWatchlist(media.id) : addToWatchlist(media))}
              className={`p-3 rounded-xl border backdrop-blur-md transition cursor-pointer ${
                inWatchlist
                  ? 'bg-rose-600/30 border-rose-500 text-rose-300'
                  : 'bg-zinc-900/80 border-white/10 text-zinc-300 hover:text-white hover:bg-zinc-800'
              }`}
              title={inWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
            >
              <Bookmark className={`w-4 h-4 ${inWatchlist ? 'fill-current text-rose-500' : ''}`} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

