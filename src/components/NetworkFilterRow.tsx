import React, { useState, useEffect } from 'react';
import { Star, Plus, Check, Play } from 'lucide-react';
import { MediaItem } from '../types/cinema';
import { useCinemaStore } from '../store/useCinemaStore';
import { NETWORK_SHOWS, tmdb } from '../services/tmdb';
import { streamResolver } from '../services/streamResolver';
import { isComingSoon } from '../utils/mediaStatus';

interface NetworkFilterRowProps {
  onSelectMedia: (item: MediaItem) => void;
  onViewAll?: () => void;
}

const NETWORKS = [
  'Netflix',
  'HBO',
  'Disney+',
  'Crunchyroll',
  'Prime Video',
  'Apple TV+',
  'Hulu',
  'Paramount+',
  'Peacock',
  'Showtime',
  'AMC',
  'FX',
  'BBC One',
];

export const NetworkFilterRow: React.FC<NetworkFilterRowProps> = ({ onSelectMedia, onViewAll }) => {
  const [selectedNetwork, setSelectedNetwork] = useState('Netflix');
  const [shows, setShows] = useState<MediaItem[]>(NETWORK_SHOWS['Netflix'] || []);
  const [loading, setLoading] = useState(false);
  const { openPlayer, isInWatchlist, addToWatchlist, removeFromWatchlist, settings } = useCinemaStore();

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    tmdb.getShowsByNetwork(selectedNetwork).then((data) => {
      if (isMounted) {
        setShows(data);
        setLoading(false);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [selectedNetwork]);

  const currentShows = shows.length > 0 ? shows : (NETWORK_SHOWS[selectedNetwork] || NETWORK_SHOWS['Netflix'] || []);

  return (
    <div className="py-3 max-w-7xl mx-auto px-6 sm:px-12">
      {/* Header */}
      <div className="mb-2.5 flex items-center justify-between border-b border-white/5 pb-2">
        <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight font-sans">
          Trending on Networks
        </h2>
        {onViewAll && (
          <button
            onClick={onViewAll}
            className="text-xs font-semibold text-red-500 hover:text-red-400 flex items-center gap-1 transition cursor-pointer"
          >
            View all →
          </button>
        )}
      </div>

      {/* Network Filter Pills (Compact) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-2 scrollbar-none">
        {NETWORKS.map((network) => {
          const isActive = selectedNetwork === network;
          return (
            <button
              key={network}
              onClick={() => setSelectedNetwork(network)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer flex-shrink-0 ${
                isActive
                  ? 'btn-cinema-red text-white font-bold shadow-md shadow-red-950'
                  : 'bg-zinc-900/90 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-white/5'
              }`}
            >
              {network}
            </button>
          );
        })}
      </div>

      {/* Content Cards for Selected Network (Compact) */}
      <div className="flex items-start gap-3.5 overflow-x-auto scrollbar-none py-1 scroll-smooth">
        {currentShows.map((item) => {
          const inWatchlist = isInWatchlist(item.id);

          return (
            <div
              key={item.id}
              onClick={() => onSelectMedia(item)}
              className="group relative flex-shrink-0 w-[145px] sm:w-[170px] md:w-[190px] cursor-pointer select-none transition-all duration-300 hover:scale-[1.03]"
            >
              <div className="relative aspect-[2/3] w-full rounded-xl overflow-hidden bg-zinc-900 shadow-xl border border-white/10 group-hover:border-red-600/50 group-hover:shadow-[0_10px_30px_rgba(229,9,20,0.3)] transition-all">
                <img
                  src={item.posterPath}
                  alt={item.title}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />

                {/* Rating on Top Right */}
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

                {/* Watchlist Plus Button on Bottom Right */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (inWatchlist) {
                      removeFromWatchlist(item.id);
                    } else {
                      addToWatchlist(item);
                    }
                  }}
                  className={`absolute bottom-2 right-2 z-20 p-1 rounded-full backdrop-blur-md border transition ${
                    inWatchlist
                      ? 'bg-red-600 border-red-500 text-white'
                      : 'bg-black/60 border-white/10 text-zinc-300 hover:text-white hover:bg-black/90'
                  }`}
                  title={inWatchlist ? 'In My List' : 'Add to My List'}
                >
                  {inWatchlist ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                </button>
              </div>

              {/* Title & Metadata */}
              <div className="mt-1.5 px-0.5">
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
