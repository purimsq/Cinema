import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MediaItem, WatchProgress } from '../types/cinema';
import { MediaCard } from './MediaCard';

interface MediaRowProps {
  title: string;
  items: MediaItem[];
  progressMap?: Record<number, WatchProgress>;
  icon?: React.ReactNode;
  onSelect: (item: MediaItem) => void;
  onViewAll?: () => void;
}

export const MediaRow: React.FC<MediaRowProps> = ({
  title,
  items,
  progressMap = {},
  icon,
  onSelect,
  onViewAll,
}) => {
  const rowRef = useRef<HTMLDivElement | null>(null);

  if (!items || items.length === 0) return null;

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
      {title && (
        <div className="mb-2.5 flex items-center justify-between border-b border-white/5 pb-2">
          <div className="flex items-center gap-2">
            {icon}
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight font-sans">
              {title}
            </h2>
            <span className="text-[11px] text-zinc-500 font-semibold font-mono">({items.length})</span>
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
      )}

      {/* Scroll Container */}
      <div
        ref={rowRef}
        className="flex items-start gap-3.5 overflow-x-auto scrollbar-none py-1 scroll-smooth"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {items.map((item) => (
          <MediaCard
            key={`${item.mediaType}-${item.id}`}
            media={item}
            progress={progressMap[item.id]}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
};
