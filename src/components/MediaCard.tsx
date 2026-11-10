import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Star, Plus, Check, Info } from 'lucide-react';
import { MediaItem, WatchProgress } from '../types/cinema';
import { useCinemaStore } from '../store/useCinemaStore';
import { getImageUrl } from '../services/tmdb';
import { streamResolver } from '../services/streamResolver';

interface MediaCardProps {
  media: MediaItem;
  progress?: WatchProgress;
  onSelect?: (item: MediaItem) => void;
}

export const MediaCard: React.FC<MediaCardProps> = ({ media, progress, onSelect }) => {
  const navigate = useNavigate();
  const { openPlayer, addToWatchlist, removeFromWatchlist, isInWatchlist, settings } = useCinemaStore();
  const inWatchlist = isInWatchlist(media.id);

  const poster = media.posterPath
    ? getImageUrl(media.posterPath, 'w500')
    : 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=500&q=80';

  const progressPercentage =
    progress && progress.duration > 0
      ? Math.min(100, Math.round((progress.currentTime / progress.duration) * 100))
      : 0;

  const handleCardClick = () => {
    if (onSelect) {
      onSelect(media);
    } else {
      navigate(`/title/${media.mediaType || 'movie'}/${media.id}`);
    }
  };

  const handleQuickPlay = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const resolved = await streamResolver.resolveStreams(media, settings, 1, 1);
    openPlayer(media, null, resolved[0]);
  };

  const handleToggleWatchlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (inWatchlist) {
      removeFromWatchlist(media.id);
    } else {
      addToWatchlist(media);
    }
  };

  return (
    <div
      onClick={handleCardClick}
      className="group relative flex-shrink-0 w-[145px] sm:w-[170px] md:w-[190px] cursor-pointer select-none transition-all duration-300 hover:scale-[1.03] hover:z-20"
    >
      {/* Poster Image Container */}
      <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden bg-zinc-900 shadow-xl border border-white/10 group-hover:border-red-600/50 group-hover:shadow-[0_10px_30px_rgba(229,9,20,0.3)] transition-all duration-300">
        <img
          src={poster}
          alt={media.title}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Rating Badge on Top Right */}
        <div className="absolute top-2 right-2 px-1.5 py-0.2 rounded-md bg-black/75 backdrop-blur-md border border-white/10 flex items-center gap-1 text-[10px] font-bold text-amber-400">
          <Star className="w-2.5 h-2.5 fill-current" />
          {media.voteAverage}
        </div>

        {/* Hover Center Overlay */}
        <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-1.5">
          {/* Quick Play Button */}
          <button
            onClick={handleQuickPlay}
            className="p-2.5 rounded-full btn-cinema-red text-white hover:scale-110 transition shadow-2xl cursor-pointer"
            title="Watch Immediately"
          >
            <Play className="w-4 h-4 fill-current ml-0.5" />
          </button>

          {/* Details Page Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleCardClick();
            }}
            className="p-2 rounded-full bg-zinc-800/90 text-white hover:bg-zinc-700 transition shadow-xl cursor-pointer"
            title="View Details Page"
          >
            <Info className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Watchlist Plus Button on Bottom Right */}
        <button
          onClick={handleToggleWatchlist}
          className={`absolute bottom-2 right-2 z-20 p-1 rounded-full backdrop-blur-md border transition ${
            inWatchlist
              ? 'bg-red-600 border-red-500 text-white'
              : 'bg-black/60 border-white/10 text-zinc-300 hover:text-white hover:bg-black/90'
          }`}
          title={inWatchlist ? 'In My List' : 'Add to My List'}
        >
          {inWatchlist ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
        </button>

        {/* Continue Watching Progress Bar */}
        {progressPercentage > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/80 overflow-hidden">
            <div
              className="h-full bg-red-600 shadow-[0_0_6px_#ef4444] transition-all duration-300"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        )}
      </div>

      {/* Card Info Beneath */}
      <div className="mt-1.5 px-0.5">
        <h3 className="text-xs sm:text-sm font-bold text-zinc-100 truncate group-hover:text-red-400 transition font-sans">
          {media.title}
        </h3>
        <p className="text-[10px] text-zinc-500 font-mono mt-0.5 uppercase">
          {media.mediaType} • {media.releaseDate ? media.releaseDate.slice(0, 4) : '2026'}
        </p>
      </div>
    </div>
  );
};
