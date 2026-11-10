import React from 'react';
import { Play, Plus } from 'lucide-react';
import { MediaItem } from '../types/cinema';
import { useCinemaStore } from '../store/useCinemaStore';

interface HeroSectionProps {
  media: MediaItem | null;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ media }) => {
  const { openPlayer, addToWatchlist, removeFromWatchlist, isInWatchlist } = useCinemaStore();

  const inWatchlist = media ? isInWatchlist(media.id) : false;

  const handlePlayNow = () => {
    if (!media) return;
    openPlayer(media, null, media.streamSources?.[0]);
  };

  const handleToggleWatchlist = () => {
    if (!media) return;
    if (inWatchlist) {
      removeFromWatchlist(media.id);
    } else {
      addToWatchlist(media);
    }
  };

  const backdrop = media?.backdropPath || 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=2400&q=85';

  return (
    <div className="relative w-full h-[85vh] min-h-[620px] max-h-[900px] flex items-center px-6 sm:px-12 lg:px-16 overflow-hidden bg-[#08090e]">
      {/* Background Graphic: Dark Epic Scenic Vista */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
        {/* Scenic Background with Dark Cinematic Color Grading */}
        <img
          src={backdrop}
          alt={media?.title || 'Hero Backdrop'}
          className="w-full h-full object-cover object-top filter brightness-[0.72] contrast-[1.12]"
        />

        {/* Diagonal Light Slashes / Neon Glass Beams */}
        <div className="absolute -top-32 right-1/4 w-32 h-[140%] diagonal-slash-1 pointer-events-none opacity-60" />
        <div className="absolute -top-32 right-[12%] w-44 h-[140%] diagonal-slash-2 pointer-events-none opacity-50" />

        {/* Dark Vignette Gradients for seamless blend into deep black */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#08090e] via-[#08090e]/85 to-transparent w-full md:w-[70%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08090e] via-transparent to-[#08090e]/50 h-full" />
      </div>

      {/* Main Content Area */}
      <div className="relative z-20 max-w-7xl w-full mx-auto">
        <div className="max-w-2xl space-y-6">
          {/* Subtitle / Tagline */}
          <div className="flex items-center gap-2.5 text-xs font-bold tracking-[0.25em] text-indigo-400 uppercase font-mono">
            <span className="w-1 h-3.5 bg-indigo-500 rounded-full shadow-[0_0_10px_#6366f1]" />
            <span>WATCH • STREAM • ENJOY</span>
          </div>

          {/* Epic Main Heading */}
          <div className="space-y-1">
            <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight text-white leading-[0.9] italic font-sans drop-shadow-md">
              DESTINED
            </h1>
            <h2 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-500 bg-clip-text text-transparent leading-[0.9] italic font-sans drop-shadow-[0_0_35px_rgba(99,102,241,0.35)]">
              TO PROTECT
            </h2>
          </div>

          {/* Description */}
          <p className="text-zinc-300 text-sm sm:text-base font-normal max-w-lg leading-relaxed drop-shadow">
            {media?.overview ||
              'A journey of courage, sacrifice and destiny that will keep you on the edge.'}
          </p>

          {/* Action Buttons */}
          <div className="flex items-center gap-4 pt-3">
            {/* Watch Now Button */}
            <button
              onClick={handlePlayNow}
              className="btn-cinema-primary text-white font-bold text-sm sm:text-base px-8 py-3.5 rounded-full flex items-center gap-2.5 transition transform hover:scale-[1.03] active:scale-95 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current ml-0.5" />
              Watch Now
            </button>

            {/* Add to My List Button */}
            <button
              onClick={handleToggleWatchlist}
              className="frosted-glass hover:bg-white/10 text-white font-semibold text-sm sm:text-base px-6 py-3.5 rounded-full flex items-center gap-2 transition cursor-pointer border border-white/15 active:scale-95"
            >
              <Plus className={`w-4 h-4 text-zinc-300 ${inWatchlist ? 'rotate-45 text-rose-400' : ''}`} />
              {inWatchlist ? 'In My List' : 'Add to My List'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
