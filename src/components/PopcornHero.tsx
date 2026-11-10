import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Info, ChevronLeft, ChevronRight, Star, Calendar, Sparkles } from 'lucide-react';
import { MediaItem } from '../types/cinema';
import { HERO_SLIDES, tmdb, getImageUrl } from '../services/tmdb';

interface PopcornHeroProps {
  onOpenDetails?: (item: MediaItem) => void;
}

export const PopcornHero: React.FC<PopcornHeroProps> = () => {
  const navigate = useNavigate();
  const [slides, setSlides] = useState<MediaItem[]>(HERO_SLIDES);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Fetch Live Daily Trending movies & TV shows for Hero slideshow
  useEffect(() => {
    let isMounted = true;
    Promise.all([
      tmdb.getDailyTrending(),
      tmdb.getWeeklyTrending(),
    ]).then(([daily, weekly]) => {
      if (isMounted) {
        // Filter items that have a backdrop image
        const combined = [...(daily || []), ...(weekly || [])];
        const uniqueItems = Array.from(new Map(combined.map((item) => [item.id, item])).values())
          .filter((item) => item.backdropPath && item.backdropPath.length > 5)
          .slice(0, 6);

        if (uniqueItems.length > 0) {
          setSlides(
            uniqueItems.map((item, idx) => ({
              ...item,
              tagline: `#0${idx + 1} - TRENDING TODAY`,
            }))
          );
        }
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const currentMedia: MediaItem = slides[currentIndex] || slides[0] || HERO_SLIDES[0];

  // Auto-advance slides every 8 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  // Navigating to Title Details Page directly on Play / Info click
  const handleNavigateToTitle = () => {
    navigate(`/title/${currentMedia.mediaType || 'movie'}/${currentMedia.id}`);
  };

  // Format real release date
  const formatReleaseDate = (dateStr?: string) => {
    if (!dateStr || dateStr === 'N/A') return 'In Theaters / Streaming';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        const d = new Date(year, month, day);
        return d.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  const backdropSrc = currentMedia.backdropPath
    ? getImageUrl(currentMedia.backdropPath, 'original')
    : 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=2400&q=85';

  return (
    <div className="relative w-full h-[76vh] sm:h-[80vh] min-h-[580px] max-h-[850px] flex items-center px-6 sm:px-12 lg:px-20 overflow-hidden bg-[#07070a]">
      {/* Background Graphic with Atmospheric Dark Vignette */}
      <div className="absolute inset-0 pointer-events-none select-none">
        <img
          key={currentMedia.id}
          src={backdropSrc}
          alt={currentMedia.title}
          className="w-full h-full object-cover object-top filter brightness-[0.6] contrast-[1.15] transition-opacity duration-1000 animate-fade-in"
        />

        {/* Cinematic Vignette Gradients */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#07070a] via-[#07070a]/90 to-transparent w-full md:w-[75%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07070a] via-[#07070a]/30 to-[#07070a]/80 h-full" />
      </div>

      {/* Main Content Area */}
      <div className="relative z-20 max-w-7xl w-full mx-auto pt-16 sm:pt-20">
        <div className="max-w-2xl space-y-4">
          {/* Tagline / Subtitle in Netflix Red */}
          <div className="flex items-center gap-2.5 text-xs font-mono font-bold tracking-wider text-red-500">
            <Sparkles className="w-3.5 h-3.5 text-red-500" />
            <span>{currentMedia.tagline || `#0${currentIndex + 1} - TRENDING TODAY`}</span>
            <div className="w-16 h-px bg-red-600/50 shadow-[0_0_8px_#ef4444]" />
          </div>

          {/* Golden Title */}
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight title-amber-glow font-sans leading-none drop-shadow-2xl">
            {currentMedia.title}
          </h1>

          {/* Metadata Row with Real Release Date */}
          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-medium text-zinc-300">
            <span className="flex items-center gap-1.5 text-amber-400 font-bold bg-amber-400/10 px-2 py-0.5 rounded-md border border-amber-400/20">
              <Star className="w-3.5 h-3.5 fill-current text-amber-400" />
              {currentMedia.voteAverage}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 font-mono text-zinc-200">
              <Calendar className="w-3.5 h-3.5 text-red-500" />
              {formatReleaseDate(currentMedia.releaseDate)}
            </span>
            <span>•</span>
            <span className="uppercase text-[11px] font-bold text-zinc-400 tracking-wider px-2 py-0.5 rounded bg-zinc-800/80 border border-white/10">
              {currentMedia.mediaType === 'movie' ? 'FILM' : 'SERIES'}
            </span>
            {currentMedia.genres && currentMedia.genres.slice(0, 3).map((g) => (
              <React.Fragment key={g}>
                <span>•</span>
                <span className="text-zinc-300">{g}</span>
              </React.Fragment>
            ))}
          </div>

          {/* Synopsis */}
          <p className="text-zinc-300 text-sm sm:text-base leading-relaxed line-clamp-3 sm:line-clamp-4 max-w-xl drop-shadow">
            {currentMedia.overview}
          </p>

          {/* Action Buttons: Both navigate to the Title Details Page */}
          <div className="flex items-center gap-4 pt-2">
            {/* Play Button -> Navigates to Title Details Page */}
            <button
              onClick={handleNavigateToTitle}
              className="btn-cinema-red text-white font-bold text-sm sm:text-base px-7 py-3 rounded-full flex items-center gap-2.5 transition transform hover:scale-[1.04] active:scale-95 cursor-pointer shadow-xl shadow-red-950/60"
            >
              <Play className="w-4 h-4 fill-current ml-0.5" />
              Play
            </button>

            {/* More Info Button -> Navigates to Title Details Page */}
            <button
              onClick={handleNavigateToTitle}
              className="px-6 py-3 rounded-full bg-zinc-900/90 hover:bg-zinc-800 text-white font-semibold text-sm sm:text-base flex items-center gap-2 transition border border-white/15 hover:border-white/30 active:scale-95 cursor-pointer shadow-lg backdrop-blur-md"
            >
              <Info className="w-4 h-4 text-zinc-300" />
              More Info
            </button>
          </div>
        </div>

        {/* Segmented Hero Progress Slider at Bottom */}
        <div className="pt-16 sm:pt-20 max-w-2xl flex items-center gap-3.5 select-none">
          <button
            onClick={handlePrev}
            className="p-1.5 rounded-full hover:bg-zinc-800/80 text-zinc-400 hover:text-white transition cursor-pointer"
            title="Previous Slide"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Segment bars for each slide */}
          <div className="flex-1 grid grid-cols-6 gap-2">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className="h-1.5 rounded-full overflow-hidden bg-zinc-800 hover:bg-zinc-700 transition cursor-pointer"
                title={`Go to slide ${idx + 1}`}
              >
                <div
                  className={`h-full transition-all duration-500 ${
                    currentIndex === idx
                      ? 'bg-gradient-to-r from-amber-400 to-red-600 w-full shadow-[0_0_8px_#ef4444]'
                      : idx < currentIndex
                      ? 'bg-zinc-600 w-full'
                      : 'w-0'
                  }`}
                />
              </button>
            ))}
          </div>

          <button
            onClick={handleNext}
            className="p-1.5 rounded-full hover:bg-zinc-800/80 text-zinc-400 hover:text-white transition cursor-pointer"
            title="Next Slide"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
