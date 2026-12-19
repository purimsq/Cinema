import React, { useState } from 'react';
import { Shuffle, Sparkles, Play, RotateCcw, X, Star } from 'lucide-react';
import { MediaItem } from '../types/cinema';
import { useCinemaStore } from '../store/useCinemaStore';
import { HERO_SLIDES, TOP_10_THIS_WEEK, WIDESCREEN_SERIES } from '../services/tmdb';
import { streamResolver } from '../services/streamResolver';
import { isComingSoon } from '../utils/mediaStatus';

interface SurpriseMeBannerProps {
  onSurpriseMe: (item: MediaItem) => void;
}

export const SurpriseMeBanner: React.FC<SurpriseMeBannerProps> = ({ onSurpriseMe }) => {
  const { openPlayer, settings } = useCinemaStore();
  const [isRolling, setIsRolling] = useState(false);
  const [pickedItem, setPickedItem] = useState<MediaItem | null>(null);
  const [tempTitle, setTempTitle] = useState('');

  const pool = [...HERO_SLIDES, ...TOP_10_THIS_WEEK, ...WIDESCREEN_SERIES].filter(
    (item) => !isComingSoon(item)
  );

  const handleStartRoulette = () => {
    setIsRolling(true);
    setPickedItem(null);

    // Fast title shuffle animation
    let count = 0;
    const interval = setInterval(() => {
      const randomIdx = Math.floor(Math.random() * pool.length);
      setTempTitle(pool[randomIdx].title);
      count++;

      if (count > 12) {
        clearInterval(interval);
        const finalItem = pool[Math.floor(Math.random() * pool.length)];
        setPickedItem(finalItem);
        setIsRolling(false);
      }
    }, 90);
  };

  const handlePlayPicked = async () => {
    if (!pickedItem) return;
    const resolved = await streamResolver.resolveStreams(pickedItem, settings, 1, 1);
    openPlayer(pickedItem, null, resolved[0]);
  };

  return (
    <div className="py-4 max-w-7xl mx-auto px-6 sm:px-12">
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-black via-[#14080b] to-[#080305] border border-white/10 p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-xl">
        {/* Ambient Red Glow */}
        <div className="absolute top-0 right-1/4 w-80 h-80 bg-red-600/15 rounded-full blur-3xl pointer-events-none" />

        {/* Text */}
        <div className="space-y-1.5 z-10 max-w-lg">
          <div className="flex items-center gap-2 text-[10px] font-mono font-bold tracking-widest text-red-500 uppercase">
            <Sparkles className="w-3 h-3" />
            <span>ENDLESS OPTIONS</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight font-sans">
            Can&apos;t decide what to watch?
          </h2>
          <p className="text-xs text-zinc-400">
            Let our cinema roulette roll the dice and pick a critically acclaimed blockbuster or trending series for your movie night.
          </p>
        </div>

        {/* Action / Result */}
        <div className="z-10 flex flex-col items-start lg:items-end gap-3">
          {pickedItem ? (
            <div className="p-4 rounded-2xl bg-zinc-900/90 border border-red-500/40 backdrop-blur-md flex items-center gap-4 animate-fade-in shadow-xl">
              <img
                src={pickedItem.posterPath || pickedItem.backdropPath}
                alt={pickedItem.title}
                className="w-12 h-16 object-cover rounded-lg shadow"
              />
              <div className="space-y-0.5">
                <p className="text-[10px] text-red-400 font-bold uppercase tracking-wider">Tonight&apos;s Match</p>
                <h4 className="text-sm font-bold text-white max-w-[180px] truncate">{pickedItem.title}</h4>
                <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono">
                  <span className="flex items-center gap-1 text-amber-400 font-bold">
                    <Star className="w-3 h-3 fill-current" />
                    {pickedItem.voteAverage}
                  </span>
                  <span>•</span>
                  <span>{pickedItem.releaseDate ? pickedItem.releaseDate.slice(0, 4) : '2026'}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 pl-2">
                <button
                  onClick={handlePlayPicked}
                  className="p-3 rounded-full btn-cinema-red text-white shadow-lg hover:scale-105 transition cursor-pointer"
                  title="Play Pick"
                >
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </button>
                <button
                  onClick={handleStartRoulette}
                  className="p-3 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition cursor-pointer"
                  title="Roll Again"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={handleStartRoulette}
              disabled={isRolling}
              className="btn-cinema-red text-white font-bold text-sm sm:text-base px-8 py-3.5 rounded-full flex items-center gap-2.5 transition transform hover:scale-105 active:scale-95 shadow-xl shadow-red-950 cursor-pointer disabled:opacity-80"
            >
              <Shuffle className={`w-4 h-4 ${isRolling ? 'animate-spin' : ''}`} />
              {isRolling ? `Rolling: ${tempTitle || '...'}` : 'Surprise me'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
