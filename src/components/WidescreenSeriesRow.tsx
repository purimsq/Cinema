import React, { useRef, useState, useEffect } from 'react';
import { Star, Play, ChevronLeft, ChevronRight } from 'lucide-react';
import { MediaItem } from '../types/cinema';
import { useCinemaStore } from '../store/useCinemaStore';
import { WIDESCREEN_SERIES, tmdb } from '../services/tmdb';
import { streamResolver } from '../services/streamResolver';
import { isComingSoon } from '../utils/mediaStatus';

interface WidescreenSeriesRowProps {
  onSelectMedia: (item: MediaItem) => void;
  onViewAll?: () => void;
}

export const WidescreenSeriesRow: React.FC<WidescreenSeriesRowProps> = ({ onSelectMedia, onViewAll }) => {
  const { openPlayer, settings } = useCinemaStore();
  const [seriesItems, setSeriesItems] = useState<MediaItem[]>(WIDESCREEN_SERIES);
  const rowRef = useRef<HTMLDivElement | null>(null);

  // Fetch live popular series from TMDB
  useEffect(() => {
    let isMounted = true;
    tmdb.getPopularSeries().then((data) => {
      if (isMounted && data.length > 0) {
        setSeriesItems(data.slice(0, 12));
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
        <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight font-sans">
          Popular Series
        </h2>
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

      {/* Widescreen Landscape Cards (Compact 16:9) */}
      <div
        ref={rowRef}
        className="flex items-start gap-4 overflow-x-auto scrollbar-none py-1 scroll-smooth"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {seriesItems.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelectMedia(item)}
            className="group relative flex-shrink-0 w-[220px] sm:w-[250px] md:w-[270px] cursor-pointer select-none transition-all duration-300 hover:scale-[1.03]"
          >
            {/* Widescreen 16:9 Container */}
            <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-zinc-900 shadow-xl border border-white/10 group-hover:border-red-600/50 group-hover:shadow-[0_10px_30px_rgba(229,9,20,0.25)] transition-all">
              <img
                src={item.backdropPath || item.posterPath}
                alt={item.title}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 filter brightness-90"
              />

              {/* Gradient Overlay for Text */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent flex flex-col justify-between p-3">
                <div />

                {/* Center Hover Play Icon (Released only) */}
                {!isComingSoon(item) && (
                  <div className="self-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={async (e) => {
                        e.stopPropagation();
                        const resolved = await streamResolver.resolveStreams(item, settings, 1, 1);
                        openPlayer(item, null, resolved[0]);
                      }}
                      className="p-2.5 rounded-full btn-cinema-red text-white shadow-xl hover:scale-110 transition cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </button>
                  </div>
                )}

                {/* Bottom Information */}
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-white tracking-tight truncate group-hover:text-red-400 transition">
                    {item.title}
                  </h3>
                  <div className="flex items-center gap-2 text-[10px] text-zinc-400 font-mono mt-0.5">
                    <span className="text-red-500 font-semibold uppercase">SERIES</span>
                    <span>•</span>
                    <span>{item.releaseDate ? item.releaseDate.slice(0, 4) : '2026'}</span>
                    <span>•</span>
                    <span className="flex items-center gap-0.5 text-amber-400 font-bold">
                      <Star className="w-2.5 h-2.5 fill-current" />
                      {item.voteAverage}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
