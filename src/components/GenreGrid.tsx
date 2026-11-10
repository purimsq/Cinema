import React from 'react';
import { GENRE_TILES } from '../services/tmdb';

interface GenreGridProps {
  onSelectGenre: (genreName: string) => void;
}

export const GenreGrid: React.FC<GenreGridProps> = ({ onSelectGenre }) => {
  return (
    <div className="py-3 max-w-7xl mx-auto px-6 sm:px-12">
      {/* Header */}
      <div className="mb-2.5 flex items-center justify-between border-b border-white/5 pb-2">
        <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight font-sans">
          Browse by genre
        </h2>
      </div>

      {/* 4x2 Grid of Genre Tiles (Compact) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {GENRE_TILES.map((tile) => (
          <div
            key={tile.name}
            onClick={() => onSelectGenre(tile.name)}
            className="group relative h-20 sm:h-24 rounded-xl overflow-hidden cursor-pointer select-none bg-zinc-900 border border-white/10 group-hover:border-red-600/50 shadow-lg transition-all duration-300 hover:scale-[1.03]"
          >
            {/* Background Film Still */}
            <img
              src={tile.image}
              alt={tile.name}
              loading="lazy"
              className="w-full h-full object-cover filter brightness-[0.55] group-hover:brightness-[0.7] transition-all duration-500 group-hover:scale-105"
            />

            {/* Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent p-4 flex items-end">
              <span className="text-sm sm:text-base font-bold text-white tracking-tight group-hover:text-red-400 transition font-sans">
                {tile.name}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
