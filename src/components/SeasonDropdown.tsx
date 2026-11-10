import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Layers } from 'lucide-react';

interface SeasonDropdownProps {
  seasonsCount: number;
  selectedSeason: number;
  onSelectSeason: (season: number) => void;
  className?: string;
  compact?: boolean;
  align?: 'left' | 'right';
}

export const SeasonDropdown: React.FC<SeasonDropdownProps> = ({
  seasonsCount,
  selectedSeason,
  onSelectSeason,
  className = '',
  compact = false,
  align = 'left',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (seasonsCount <= 0) return null;

  return (
    <div ref={dropdownRef} className={`relative inline-block ${className}`}>
      {/* Dropdown Trigger Pill Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`group flex items-center justify-between gap-2.5 transition-all duration-200 cursor-pointer select-none rounded-full ${
          compact
            ? 'px-3 py-1.5 text-xs font-semibold bg-zinc-900/90 hover:bg-zinc-800 text-zinc-200 border border-white/10 hover:border-red-500/50'
            : 'px-4 py-2 text-xs font-bold bg-[#121218]/95 hover:bg-[#1a1a24] text-white border border-white/15 hover:border-red-600/60 shadow-lg shadow-black/50 hover:shadow-red-950/20'
        } ${isOpen ? 'border-red-600 ring-2 ring-red-600/30 bg-[#161622] text-white' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-full bg-red-600/20 flex items-center justify-center">
            <Layers className={`w-3 h-3 transition-colors ${isOpen ? 'text-red-500' : 'text-red-400'}`} />
          </div>
          <span className="tracking-wide font-sans">Season {selectedSeason}</span>
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-red-500' : 'text-zinc-400 group-hover:text-zinc-200'
          }`}
        />
      </button>

      {/* Dropdown Menu - Strictly Opens Downwards */}
      {isOpen && (
        <div
          className={`absolute top-full mt-2 z-50 w-48 py-1.5 bg-[#0a0a0f]/98 backdrop-blur-2xl border border-red-600/30 rounded-xl shadow-[0_16px_40px_rgba(0,0,0,0.95),0_0_20px_rgba(229,9,20,0.2)] animate-fade-in origin-top ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
          role="listbox"
        >
          {/* Header Label */}
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400 border-b border-white/5 flex items-center justify-between">
            <span className="font-mono text-zinc-400">Select Season</span>
            <span className="text-zinc-500 font-mono text-[9px]">{seasonsCount} Total</span>
          </div>

          {/* Season Options List */}
          <div className="max-h-56 overflow-y-auto p-1 space-y-1 custom-scrollbar">
            {Array.from({ length: seasonsCount }).map((_, idx) => {
              const seasonNum = idx + 1;
              const isSelected = selectedSeason === seasonNum;

              return (
                <button
                  key={seasonNum}
                  type="button"
                  onClick={() => {
                    onSelectSeason(seasonNum);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'btn-cinema-red text-white shadow-md shadow-red-950/50'
                      : 'text-zinc-300 hover:text-white hover:bg-zinc-800/80 active:bg-zinc-700/80'
                  }`}
                  role="option"
                  aria-selected={isSelected}
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-red-500/60'}`} />
                    <span>Season {seasonNum}</span>
                  </div>

                  {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
