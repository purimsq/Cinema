import React, { useRef, useState, useEffect } from 'react';
import { Star, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { MediaItem } from '../types/cinema';
import { useCinemaStore } from '../store/useCinemaStore';
import { TOP_10_THIS_WEEK, tmdb } from '../services/tmdb';
import { streamResolver } from '../services/streamResolver';
import { isComingSoon } from '../utils/mediaStatus';

interface Top10RowProps {
  onSelectMedia: (item: MediaItem) => void;
  onViewAll?: () => void;
}

export const Top10Row: React.FC<Top10RowProps> = ({ onSelectMedia, onViewAll }) => {
  const { openPlayer, isInWatchlist, settings } = useCinemaStore();
  const [topItems, setTopItems] = useState<MediaItem[]>(TOP_10_THIS_WEEK);
  const rowRef = useRef<HTMLDivElement | null>(null);

  // Fetch live Weekly Trending from TMDB
  useEffect(() => {
    let isMounted = true;
    tmdb.getWeeklyTrending().then((data) => {
      if (isMounted && data.length > 0) {
        setTopItems(data.slice(0, 10));
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    if (rowRef.current) {
      const scrollAmount = rowRef.current.clientWidth * 0.75;
      rowRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  return (
    <div className="py-3 max-w-7xl mx-auto px-6 sm:px-12">
      {/* Header */}
      <div className="mb-2.5 flex items-center justify-between border-b border-white/5 pb-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight font-sans">
            Top 10 This Week
          </h2>
        </div>

        <div className="flex items-center gap-3">
          {onViewAll && (
            <button
              onClick={onViewAll}
              className="text-xs font-semibold text-red-500 hover:text-red-400 flex items-center gap-1 transition cursor-pointer"
            >
              View all →
            </button>
          )}

          <div className="flex items-center gap-1 ml-1">
            <button
              onClick={() => scroll('left')}
              className="p-1 rounded-full bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white transition cursor-pointer"
              title="Previous"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => scroll('right')}
              className="p-1 rounded-full bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white transition cursor-pointer"
              title="Next"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Row with Giant 3D Rank Numbers */}
      <div
        ref={rowRef}
        className="flex items-start gap-4 overflow-x-auto scrollbar-none py-1 scroll-smooth"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {topItems.map((item, index) => {
          const rank = item.rank || index + 1;

          return (
            <div
              key={item.id}
              onClick={() => onSelectMedia(item)}
              className="group relative flex-shrink-0 w-[145px] sm:w-[170px] md:w-[190px] cursor-pointer select-none transition-all duration-300 hover:scale-[1.03]"
            >
              {/* Card Container */}
              <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden bg-zinc-900 shadow-xl border border-white/10 group-hover:border-red-600/50 group-hover:shadow-[0_10px_30px_rgba(229,9,20,0.3)] transition-all">
                {/* Poster Image */}
                <img
                  src={item.posterPath}
                  alt={item.title}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />

                {/* Rating Badge on Top Right */}
                <div className="absolute top-2 right-2 px-1.5 py-0.2 rounded-md bg-black/75 backdrop-blur-md border border-white/10 flex items-center gap-1 text-[10px] font-bold text-amber-400">
                  <Star className="w-2.5 h-2.5 fill-current" />
                  {item.voteAverage}
                </div>

                {/* Hover Play Button (Released only) */}
                {!isComingSoon(item) && (
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      onClick={async (e) => {
                        e.stopPropagation();
                        const resolved = await streamResolver.resolveStreams(item, settings, 1, 1);
                        openPlayer(item, null, resolved[0]);
                      }}
                      className="p-3 rounded-full btn-cinema-red text-white shadow-xl hover:scale-110 transition cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </button>
                  </div>
                )}

                {/* Giant 3D Rank Number on Bottom Left */}
                <div className="absolute -bottom-1 -left-1 z-20 pointer-events-none select-none">
                  <span className="rank-number text-6xl sm:text-7xl tracking-tighter">
                    {rank}
                  </span>
                </div>
              </div>

              {/* Title & Metadata */}
              <div className="mt-1.5 pl-10 pr-1">
                <h3 className="text-xs sm:text-sm font-bold text-zinc-100 truncate group-hover:text-red-400 transition font-sans">
                  {item.title}
                </h3>
                <p className="text-[10px] text-zinc-500 font-mono mt-0.5 uppercase">
                  {item.mediaType} • {item.releaseDate ? item.releaseDate.slice(0, 4) : '2026'}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
