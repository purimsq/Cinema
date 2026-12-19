import React, { useState, useRef, useEffect } from 'react';
import { SlidersHorizontal, RotateCcw, X, Check } from 'lucide-react';
import {
  DiscoverContentType,
  DiscoverFilters,
  DiscoverSortBy,
  ReleaseStatusFilter,
} from '../types/cinema';
import {
  CONTENT_TYPE_OPTIONS,
  DEFAULT_FILTERS,
  GENRE_OPTIONS,
  YEAR_OPTIONS,
  countActiveFilters,
} from '../utils/genres';

interface FilterBarProps {
  filters: DiscoverFilters;
  onChange: (next: DiscoverFilters) => void;
  allowedTypes?: DiscoverContentType[];
  subtle?: boolean;
  align?: 'left' | 'right';
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  onChange,
  allowedTypes,
  subtle = false,
  align = 'right',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const activeCount = countActiveFilters(filters);

  const typeOptions = allowedTypes
    ? CONTENT_TYPE_OPTIONS.filter((o) => allowedTypes.includes(o.value))
    : CONTENT_TYPE_OPTIONS;

  // Close on click outside or Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen]);

  const toggleGenre = (key: string) => {
    const exists = filters.genres.includes(key);
    const genres = exists
      ? filters.genres.filter((g) => g !== key)
      : [...filters.genres, key];
    onChange({ ...filters, genres });
  };

  const handleReset = () => {
    onChange({
      ...DEFAULT_FILTERS,
      contentType: allowedTypes && allowedTypes.length === 1 ? allowedTypes[0] : 'all',
    });
  };

  return (
    <div ref={wrapperRef} className="relative inline-flex items-center gap-1.5 z-30 select-none">
      {/* Reset pill (only visible when at least 1 filter is active) */}
      {activeCount > 0 && (
        <button
          type="button"
          onClick={handleReset}
          className="h-8 px-2.5 rounded-full bg-zinc-900/75 hover:bg-zinc-800 border border-white/10 text-zinc-400 hover:text-white text-[11px] font-medium flex items-center gap-1 transition-all duration-200 cursor-pointer animate-fade-in"
          title="Clear all filters"
        >
          <X className="w-3 h-3" />
          <span className="hidden sm:inline">Clear</span>
        </button>
      )}

      {/* Minimalist Trigger Button with Active Count Badge */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className={`${
          subtle ? 'h-9 px-3.5' : 'h-8 px-3.5'
        } rounded-full text-xs font-semibold flex items-center gap-2 border transition-all duration-200 cursor-pointer backdrop-blur-xl active:scale-95 ${
          isOpen || activeCount > 0
            ? 'bg-[#14141d]/95 border-red-500/50 text-white shadow-[0_0_20px_rgba(229,9,20,0.22)]'
            : subtle
            ? 'bg-zinc-900/35 hover:bg-zinc-900/80 border-white/10 hover:border-white/25 text-zinc-400 hover:text-white shadow-[0_8px_24px_rgba(0,0,0,0.35)]'
            : 'bg-zinc-900/85 hover:bg-zinc-800 border-white/12 hover:border-white/25 text-zinc-200 hover:text-white'
        }`}
      >
        <SlidersHorizontal
          className={`w-3.5 h-3.5 transition-colors ${
            isOpen || activeCount > 0 ? 'text-red-500' : 'text-current'
          }`}
        />
        <span>Filters</span>
        {activeCount > 0 && (
          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-mono font-bold flex items-center justify-center shadow-[0_0_10px_rgba(229,9,20,0.7)]">
            {activeCount}
          </span>
        )}
      </button>

      {/* Smoothly Expanding Popover Panel */}
      <div
        className={`absolute top-full mt-2 w-[310px] sm:w-[440px] rounded-2xl bg-[#0b0b12]/96 border border-white/12 backdrop-blur-2xl shadow-[0_24px_70px_rgba(0,0,0,0.92),0_0_30px_rgba(229,9,20,0.12)] p-4 space-y-3.5 transition-all duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          align === 'right' ? 'right-0 origin-top-right' : 'left-0 origin-top-left'
        } ${
          isOpen
            ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 scale-90 -translate-y-2 pointer-events-none'
        }`}
      >
        {/* Content Type Row */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 font-bold">
              Format
            </span>
            {activeCount > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="text-[10px] text-red-400 hover:text-red-300 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                Reset
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {typeOptions.map((opt) => {
              const active = filters.contentType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ ...filters, contentType: opt.value })}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                    active
                      ? 'btn-cinema-red text-white shadow-sm'
                      : 'bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-white/5'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Multi-select Genre Chips */}
        <div className="space-y-1.5 pt-2.5 border-t border-white/5">
          <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 font-bold block">
            Genres {filters.genres.length > 0 && `(${filters.genres.length})`}
          </span>
          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto scrollbar-none">
            {GENRE_OPTIONS.map((genre) => {
              const isSelected = filters.genres.includes(genre.key);
              return (
                <button
                  key={genre.key}
                  type="button"
                  onClick={() => toggleGenre(genre.key)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition cursor-pointer flex items-center gap-1 border ${
                    isSelected
                      ? 'bg-red-600/25 border-red-500 text-white font-semibold'
                      : 'bg-zinc-900/70 hover:bg-zinc-800 border-white/5 text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {isSelected && <Check className="w-2.5 h-2.5 text-red-400" />}
                  <span>{genre.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Availability + Sort / Year / Rating */}
        <div className="space-y-2.5 pt-2.5 border-t border-white/5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 font-bold">
              Release
            </span>
            <div className="inline-flex items-center p-0.5 rounded-full bg-zinc-900 border border-white/10">
              {(
                [
                  { value: 'all', label: 'All' },
                  { value: 'released', label: 'Watch Now' },
                  { value: 'upcoming', label: 'Coming Soon' },
                ] as { value: ReleaseStatusFilter; label: string }[]
              ).map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => onChange({ ...filters, status: s.value })}
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold transition cursor-pointer ${
                    filters.status === s.value
                      ? s.value === 'upcoming'
                        ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40'
                        : 'bg-white/15 text-white'
                      : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <select
              value={filters.sortBy}
              onChange={(e) =>
                onChange({ ...filters, sortBy: e.target.value as DiscoverSortBy })
              }
              aria-label="Sort results"
              className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-[11px] font-medium text-zinc-200 focus:outline-none focus:border-red-500 cursor-pointer"
            >
              <option value="popularity.desc">Popular</option>
              <option value="vote_average.desc">Top Rated</option>
              <option value="newest">Newest</option>
            </select>

            <select
              value={filters.year}
              onChange={(e) => onChange({ ...filters, year: e.target.value })}
              aria-label="Filter by year"
              className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-[11px] font-medium text-zinc-200 focus:outline-none focus:border-red-500 cursor-pointer"
            >
              {YEAR_OPTIONS.map((y) => (
                <option key={y.value || 'all'} value={y.value}>
                  {y.label}
                </option>
              ))}
            </select>

            <select
              value={String(filters.minRating)}
              onChange={(e) =>
                onChange({ ...filters, minRating: Number(e.target.value) || 0 })
              }
              aria-label="Filter by minimum rating"
              className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-[11px] font-medium text-zinc-200 focus:outline-none focus:border-red-500 cursor-pointer"
            >
              <option value="0">Any Rating</option>
              <option value="6">6+ Stars</option>
              <option value="7">7+ Stars</option>
              <option value="8">8+ Stars</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
