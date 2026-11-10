import React, { useState, useEffect } from 'react';
import { X, Play, Plus, Check, Star, Clock, Layers, Film, CheckCircle2 } from 'lucide-react';
import { MediaItem, StreamSource, Episode } from '../types/cinema';
import { useCinemaStore } from '../store/useCinemaStore';
import { streamResolver } from '../services/streamResolver';
import { getImageUrl } from '../services/tmdb';

interface MediaDetailModalProps {
  media: MediaItem | null;
  onClose: () => void;
}

export const MediaDetailModal: React.FC<MediaDetailModalProps> = ({ media, onClose }) => {
  const {
    openPlayer,
    addToWatchlist,
    removeFromWatchlist,
    isInWatchlist,
    settings,
  } = useCinemaStore();

  const [streams, setStreams] = useState<StreamSource[]>([]);
  const [loadingStreams, setLoadingStreams] = useState(true);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [selectedEpisode, setSelectedEpisode] = useState<number>(1);

  useEffect(() => {
    if (!media) return;

    let isMounted = true;
    setLoadingStreams(true);

    streamResolver
      .resolveStreams(media, settings, selectedSeason, selectedEpisode)
      .then((resolved) => {
        if (isMounted) {
          setStreams(resolved);
          setLoadingStreams(false);
        }
      })
      .catch(() => {
        if (isMounted) setLoadingStreams(false);
      });

    return () => {
      isMounted = false;
    };
  }, [media, selectedSeason, selectedEpisode, settings]);

  if (!media) return null;

  const inWatchlist = isInWatchlist(media.id);
  const backdrop = media.backdropPath
    ? getImageUrl(media.backdropPath, 'original')
    : 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1920&q=80';

  const handleStartPlayback = (stream?: StreamSource) => {
    const chosenStream = stream || streams[0] || null;
    const episodeData: Episode | null =
      media.mediaType !== 'movie'
        ? {
            episodeNumber: selectedEpisode,
            name: `Episode ${selectedEpisode}`,
            overview: '',
            stillPath: '',
            airDate: '',
          }
        : null;

    openPlayer(media, episodeData, chosenStream);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-black/85 backdrop-blur-xl animate-fade-in">
      <div
        className="relative w-full max-w-4xl bg-[#0a0a0f] rounded-[32px] overflow-hidden shadow-2xl border border-white/10 my-auto text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Backdrop Banner */}
        <div className="relative h-64 sm:h-80 w-full overflow-hidden">
          <img
            src={backdrop}
            alt={media.title}
            className="w-full h-full object-cover object-center filter brightness-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f] via-[#0a0a0f]/60 to-transparent" />

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-black/60 hover:bg-red-600 text-white transition border border-white/10 shadow-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Floating Badges */}
          <div className="absolute bottom-6 left-6 sm:left-8 flex flex-wrap items-center gap-3">
            <span className="px-3.5 py-1 rounded-full btn-cinema-red text-white text-xs font-bold uppercase tracking-wider shadow-md">
              {media.mediaType}
            </span>
            <span className="px-3 py-1 rounded-full bg-black/60 text-amber-400 border border-white/10 flex items-center gap-1.5 text-xs font-bold shadow-sm">
              <Star className="w-3.5 h-3.5 fill-current" />
              {media.voteAverage}
            </span>
            <span className="text-zinc-300 text-xs font-bold bg-black/60 px-3 py-1 rounded-full border border-white/10 shadow-sm font-mono">
              {media.releaseDate ? media.releaseDate.slice(0, 4) : '2026'}
            </span>
            {media.runtime && (
              <span className="text-zinc-300 text-xs font-semibold bg-black/60 px-3 py-1 rounded-full border border-white/10 shadow-sm flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                {Math.floor(media.runtime / 60)}h {media.runtime % 60}m
              </span>
            )}
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Title & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-sans">
                {media.title}
              </h2>
              <p className="text-sm font-medium text-zinc-400 mt-1">
                {media.genres.join(' • ')}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => handleStartPlayback()}
                className="btn-cinema-red text-white font-bold text-sm px-6 py-3 rounded-full flex items-center gap-2 shadow-lg transition transform hover:scale-105 active:scale-95 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current ml-0.5" />
                Watch Now
              </button>

              <button
                onClick={() => (inWatchlist ? removeFromWatchlist(media.id) : addToWatchlist(media))}
                className={`p-3 rounded-full border transition cursor-pointer shadow-sm ${
                  inWatchlist
                    ? 'bg-red-600 border-red-500 text-white'
                    : 'bg-zinc-800 border-white/10 text-zinc-300 hover:text-white'
                }`}
                title={inWatchlist ? 'In My List' : 'Add to My List'}
              >
                {inWatchlist ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Synopsis */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 font-mono">Overview</h3>
            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed font-normal">
              {media.overview}
            </p>
          </div>

          {/* Episode Selector for Series / Anime */}
          {media.mediaType !== 'movie' && (
            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300 font-mono flex items-center gap-2">
                  <Film className="w-4 h-4 text-red-500" />
                  Select Episode
                </h3>
                <span className="text-xs text-zinc-400 font-medium font-mono">Season {selectedSeason}</span>
              </div>

              {/* Episode Pills */}
              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto pr-1">
                {Array.from({ length: media.numberOfEpisodes || 12 }).map((_, idx) => {
                  const epNum = idx + 1;
                  const isSelected = selectedEpisode === epNum;
                  return (
                    <button
                      key={epNum}
                      onClick={() => setSelectedEpisode(epNum)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                        isSelected
                          ? 'btn-cinema-red text-white shadow-md'
                          : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
                      }`}
                    >
                      EP {epNum}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stream Sources List */}
          <div className="space-y-3 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300 font-mono flex items-center gap-2">
                <Layers className="w-4 h-4 text-red-500" />
                Available Streams ({streams.length})
              </h3>
              <span className="text-xs text-emerald-400 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Ad-Free Fast CDN
              </span>
            </div>

            {loadingStreams ? (
              <div className="p-4 rounded-2xl bg-zinc-900 border border-white/5 text-center text-xs text-zinc-400">
                Finding available high-speed streams...
              </div>
            ) : streams.length === 0 ? (
              <div className="p-4 rounded-2xl bg-zinc-900 border border-white/5 text-center text-xs text-zinc-400">
                No streams found. Check provider in settings.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {streams.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => handleStartPlayback(s)}
                    className="p-3.5 rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 border border-white/5 hover:border-red-500/50 text-left transition flex items-center justify-between group cursor-pointer shadow-sm"
                  >
                    <div className="space-y-1 overflow-hidden pr-3">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-red-600/20 text-red-400 border border-red-500/30 text-[10px] font-bold">
                          {s.quality}
                        </span>
                        <span className="text-xs font-bold text-white truncate group-hover:text-red-400 transition">
                          {s.provider}
                        </span>
                        {s.size && <span className="text-[11px] text-zinc-400">{s.size}</span>}
                      </div>
                      <p className="text-[11px] text-zinc-400 truncate">{s.name}</p>
                    </div>

                    <div className="p-2 rounded-full bg-zinc-800 group-hover:btn-cinema-red text-zinc-300 group-hover:text-white transition">
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
