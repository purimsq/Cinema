import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Play,
  Plus,
  Check,
  Star,
  Clock,
  Share2,
  Film,
  X,
  Calendar,
} from 'lucide-react';
import { MediaItem, Episode, StreamSource } from '../types/cinema';
import { tmdb } from '../services/tmdb';
import { streamResolver } from '../services/streamResolver';
import { useCinemaStore } from '../store/useCinemaStore';
import { MediaCard } from '../components/MediaCard';
import { SeasonDropdown } from '../components/SeasonDropdown';
import {
  isComingSoon,
  isUnreleasedDate,
  formatReleaseDateLabel,
  formatShortReleaseDate,
  getComingSoonLabel,
  getComingSoonPillLabel,
} from '../utils/mediaStatus';

export const TitleDetailPage: React.FC = () => {
  const { type, id } = useParams<{ type?: string; id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { openPlayer, addToWatchlist, removeFromWatchlist, isInWatchlist, settings, getProgress } = useCinemaStore();

  const urlSeason = Number(searchParams.get('season')) || 0;
  const urlEpisode = Number(searchParams.get('episode')) || 0;

  const [media, setMedia] = useState<MediaItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSeason, setSelectedSeason] = useState(urlSeason > 0 ? urlSeason : 1);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showTrailer, setShowTrailer] = useState(false);

  const mediaId = Number(id);
  const mediaType: 'movie' | 'tv' | 'anime' = (type as any) || 'movie';

  // Fetch Media Details on Mount
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const saved = getProgress(mediaId);
    setSelectedSeason(urlSeason > 0 ? urlSeason : (saved?.season || 1));

    tmdb.getTitleDetails(mediaType, mediaId).then((data) => {
      if (isMounted) {
        setMedia(data);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [mediaType, mediaId, urlSeason]);

  // Fetch Episodes when Season Changes
  useEffect(() => {
    if (!media || media.mediaType === 'movie') return;

    let isMounted = true;
    setLoadingEpisodes(true);

    tmdb.getSeasonEpisodes(media.id, selectedSeason).then((eps) => {
      if (isMounted) {
        setEpisodes(eps);
        setLoadingEpisodes(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [media, selectedSeason]);

  // Dynamically load official trailer if missing from initial media payload
  useEffect(() => {
    if (!media || media.trailerUrl) return;

    let isMounted = true;
    tmdb.getTrailerForMedia(media.mediaType, media.id).then((url) => {
      if (isMounted && url) {
        setMedia((prev) => (prev ? { ...prev, trailerUrl: url } : prev));
      }
    });

    return () => {
      isMounted = false;
    };
  }, [media]);

  // Close trailer modal on Escape key
  useEffect(() => {
    if (!showTrailer) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowTrailer(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showTrailer]);

  const inWatchlist = media ? isInWatchlist(media.id) : false;
  const comingSoon = isComingSoon(media);
  const savedProgress = media ? getProgress(media.id) : undefined;
  const bookmarkedSeason = urlSeason > 0 ? urlSeason : (savedProgress?.season || 1);
  const bookmarkedEpisode = urlEpisode > 0 ? urlEpisode : (savedProgress?.episode || 0);

  // Scroll highlighted episode into view when arriving from Continue Watching with ?episode=
  useEffect(() => {
    if (!loadingEpisodes && urlEpisode > 0 && episodes.length > 0) {
      const el = document.getElementById(`episode-card-${urlEpisode}`);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 120);
      }
    }
  }, [loadingEpisodes, urlEpisode, episodes.length]);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handlePlayNow = async (episode?: Episode, stream?: StreamSource) => {
    if (!media || comingSoon) return;
    if (episode && isUnreleasedDate(episode.airDate)) return;
    const isSeries = media.mediaType !== 'movie';
    const seasonToPlay = episode ? selectedSeason : bookmarkedSeason;
    const epNum = episode
      ? episode.episodeNumber
      : isSeries
      ? (bookmarkedEpisode > 0 ? bookmarkedEpisode : 1)
      : 1;

    let chosenStream = stream;
    if (!chosenStream) {
      const resolved = await streamResolver.resolveStreams(
        media,
        settings,
        seasonToPlay,
        epNum
      );
      chosenStream = resolved[0];
    }

    const activeEpObj: Episode | null = episode
      ? episode
      : isSeries
      ? episodes.find((e) => e.episodeNumber === epNum) || {
          episodeNumber: epNum,
          name: `Episode ${epNum}`,
          overview: '',
          stillPath: media.backdropPath || media.posterPath,
          airDate: '',
        }
      : null;

    openPlayer(media, activeEpObj, chosenStream, null, seasonToPlay);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07070a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-red-500 animate-pulse">
          <Film className="w-10 h-10" />
          <p className="text-xs font-mono tracking-widest text-zinc-400 uppercase">Loading title...</p>
        </div>
      </div>
    );
  }

  if (!media) {
    return (
      <div className="min-h-screen bg-[#07070a] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <Film className="w-12 h-12 text-red-500 mb-3 animate-pulse" />
        <h2 className="text-xl font-bold text-white mb-2">Loading Cinema Catalog</h2>
        <p className="text-xs text-zinc-400 mb-5">Connecting to the streaming network...</p>
        <button
          onClick={() => navigate('/')}
          className="btn-cinema-red text-white px-6 py-2.5 rounded-full font-bold text-xs cursor-pointer"
        >
          Return to Browse
        </button>
      </div>
    );
  }

  const backdrop = media.backdropPath || media.posterPath;
  const seasonsCount = media.numberOfSeasons || 1;

  // Extract authentic 11-char YouTube ID from any YouTube URL format
  const extractYouTubeId = (url?: string): string => {
    if (!url) return '';
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    if (match && match[1]) return match[1];
    if (url.length === 11 && !url.includes('/') && !url.includes('.')) return url;
    return '';
  };

  const trailerId = extractYouTubeId(media.trailerUrl);

  return (
    <div className="min-h-screen bg-[#07070a] text-zinc-100 pb-20 font-sans select-none animate-fade-in">
      {/* 1. Compact Full-Bleed Netflix Hero Header */}
      <div className="relative w-full h-[60vh] min-h-[440px] max-h-[580px] flex items-end px-6 sm:px-12 lg:px-16 pb-8 overflow-hidden">
        {/* Full Backdrop */}
        <div className="absolute inset-0 pointer-events-none select-none">
          <img
            src={backdrop}
            alt={media.title}
            className="w-full h-full object-cover object-top filter brightness-[0.68] contrast-[1.12]"
          />
          {/* Gradients */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#07070a] via-[#07070a]/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07070a] via-[#07070a]/80 to-transparent w-full md:w-3/4" />
        </div>

        {/* Hero Title & Actions */}
        <div className="relative z-10 max-w-3xl space-y-3.5">
          {/* Metadata Badges */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            {(!comingSoon || media.voteAverage > 0) && (
              <span className="flex items-center gap-1 text-amber-400 bg-black/60 border border-white/10 px-2 py-0.5 rounded-full font-bold text-[11px]">
                <Star className="w-3 h-3 fill-current" />
                {media.voteAverage}
              </span>
            )}

            <span className="font-mono text-zinc-300 bg-black/60 border border-white/10 px-2 py-0.5 rounded-full text-[11px]">
              {comingSoon
                ? formatReleaseDateLabel(media.releaseDate)
                : media.releaseDate
                ? media.releaseDate.slice(0, 4)
                : '2026'}
            </span>

            {comingSoon && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {getComingSoonPillLabel(media)}
              </span>
            )}

            <span className="px-2 py-0.5 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 text-[10px] font-bold">
              {media.mediaType === 'movie' ? 'MOVIE' : `${seasonsCount} SEASONS`}
            </span>

            <span className="px-1.5 py-0.2 rounded border border-white/20 text-zinc-300 text-[10px] font-bold">
              4K ULTRA HD
            </span>

            <span className="px-1.5 py-0.2 rounded border border-white/20 text-zinc-300 text-[10px] font-bold">
              DOLBY 5.1
            </span>

            {media.runtime && (
              <span className="text-zinc-300 flex items-center gap-1 text-xs">
                <Clock className="w-3 h-3 text-zinc-400" />
                {Math.floor(media.runtime / 60)}h {media.runtime % 60}m
              </span>
            )}
          </div>

          {/* Title */}
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-none drop-shadow-md">
            {media.title}
          </h1>

          {/* Synopsis */}
          <p className="text-zinc-300 text-xs sm:text-sm leading-relaxed max-w-2xl line-clamp-3">
            {media.overview}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {comingSoon ? (
              <button
                type="button"
                disabled
                className="px-6 py-2.5 rounded-full bg-zinc-900/90 border border-amber-500/40 text-amber-300 font-bold text-xs sm:text-sm flex items-center gap-2 cursor-not-allowed opacity-90 shadow-lg"
                title="This title has not been released yet"
              >
                <Calendar className="w-4 h-4" />
                <span>{getComingSoonLabel(media)}</span>
              </button>
            ) : (
              <button
                onClick={() => handlePlayNow()}
                className="btn-cinema-red text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-full flex items-center gap-2 shadow-xl shadow-red-950/60 hover:scale-105 transition transform cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current ml-0.5" />
                {media.mediaType !== 'movie' && bookmarkedEpisode > 0
                  ? `Watch S${bookmarkedSeason}:E${bookmarkedEpisode}`
                  : 'Watch Now'}
              </button>
            )}

            {trailerId && (
              <button
                onClick={() => setShowTrailer(true)}
                className="px-4 py-2.5 rounded-full border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 hover:border-amber-400 text-xs sm:text-sm font-semibold flex items-center gap-2 text-amber-300 hover:text-white transition transform hover:scale-105 active:scale-95 cursor-pointer shadow-lg"
                title={`Watch Official Trailer for ${media.title}`}
              >
                <Film className="w-4 h-4 text-amber-400" />
                <span>Trailer</span>
              </button>
            )}

            <button
              onClick={() => (inWatchlist ? removeFromWatchlist(media.id) : addToWatchlist(media))}
              className={`px-4 py-2.5 rounded-full border backdrop-blur-md text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                inWatchlist
                  ? 'bg-red-600 border-red-500 text-white'
                  : 'bg-zinc-900/80 hover:bg-zinc-800 border-white/10 text-white'
              }`}
            >
              {inWatchlist ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {inWatchlist ? 'In My List' : 'Add to My List'}
            </button>

            <button
              onClick={handleShare}
              className="p-2.5 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-white/10 text-zinc-300 hover:text-white transition cursor-pointer"
              title="Share Link"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>

            {copiedLink && (
              <span className="text-[11px] text-emerald-400 font-bold animate-fade-in">
                Link copied!
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Body Content Container */}
      <div className="max-w-7xl mx-auto px-6 sm:px-12 space-y-8 pt-4">
        {/* Full Episode & Season Browser (For Series & Anime) */}
        {media.mediaType !== 'movie' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-3">
              <div>
                <h2 className="text-xl font-bold text-white tracking-tight font-sans">
                  Episodes & Chapters
                </h2>
                <p className="text-[11px] text-zinc-400 mt-0.5">Click any episode to start streaming immediately</p>
              </div>

              {/* Season Dropdown - Opens Downwards with Netflix Theme */}
              <SeasonDropdown
                seasonsCount={seasonsCount}
                selectedSeason={selectedSeason}
                onSelectSeason={setSelectedSeason}
                align="right"
              />
            </div>

            {/* Episode List Cards (Netflix Style with compact layout & progress) */}
            {loadingEpisodes ? (
              <div className="p-6 text-center text-zinc-500 text-xs">Loading season episodes...</div>
            ) : (
              <div className="space-y-2.5">
                {episodes.map((ep) => {
                  const epUpcoming = comingSoon || isUnreleasedDate(ep.airDate);
                  const isBookmarkedEp =
                    !epUpcoming &&
                    bookmarkedEpisode > 0 &&
                    bookmarkedSeason === selectedSeason &&
                    ep.episodeNumber === bookmarkedEpisode;

                  return (
                    <div
                      id={`episode-card-${ep.episodeNumber}`}
                      key={ep.episodeNumber}
                      onClick={() => {
                        if (!epUpcoming) handlePlayNow(ep);
                      }}
                      className={`group p-3 rounded-xl border transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                        epUpcoming
                          ? 'bg-zinc-900/25 border-white/5 opacity-75 cursor-not-allowed'
                          : isBookmarkedEp
                          ? 'bg-red-950/20 hover:bg-red-950/30 border-red-500/60 shadow-[0_0_20px_rgba(229,9,20,0.15)] cursor-pointer'
                          : 'bg-zinc-900/40 hover:bg-zinc-900/90 border-white/5 hover:border-red-600/40 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-start gap-3.5 flex-1">
                        {/* Episode Still / Thumbnail */}
                        <div className="relative w-28 sm:w-36 aspect-video rounded-lg overflow-hidden bg-zinc-800 flex-shrink-0">
                          <img
                            src={ep.stillPath || backdrop}
                            alt={ep.name}
                            className={`w-full h-full object-cover transition duration-300 ${
                              epUpcoming ? 'grayscale-[40%]' : 'group-hover:scale-105'
                            }`}
                          />
                          {!epUpcoming && (
                            <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 flex items-center justify-center transition">
                              <div className="p-2 rounded-full btn-cinema-red text-white opacity-0 group-hover:opacity-100 transition transform scale-75 group-hover:scale-100 shadow-lg">
                                <Play className="w-3 h-3 fill-current ml-0.5" />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Episode Info */}
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-mono font-bold text-red-500">
                              EP {ep.episodeNumber}
                            </span>
                            <h4 className={`text-xs sm:text-sm font-bold text-white transition ${!epUpcoming ? 'group-hover:text-red-400' : ''}`}>
                              {ep.name}
                            </h4>
                            {epUpcoming && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[9px] font-bold uppercase tracking-wider flex items-center gap-1">
                                <Calendar className="w-2.5 h-2.5" />
                                {ep.airDate ? `Airs ${formatShortReleaseDate(ep.airDate)}` : 'Coming Soon'}
                              </span>
                            )}
                            {isBookmarkedEp && (
                              <span className="px-2 py-0.5 rounded-full bg-red-600/90 text-white text-[9px] font-bold uppercase tracking-wider">
                                Last Watched
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
                            {ep.overview}
                          </p>
                          {ep.runtime && (
                            <span className="text-[10px] text-zinc-500 font-mono">
                              {ep.runtime}m
                            </span>
                          )}
                        </div>
                      </div>

                      {!epUpcoming && (
                        <div className="hidden sm:flex items-center text-xs font-bold text-red-500 opacity-0 group-hover:opacity-100 transition pr-2">
                          Play Episode →
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Cast & Crew Carousel */}
        {media.credits?.cast && media.credits.cast.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-white tracking-tight font-sans border-b border-white/5 pb-2">
              Cast & Creatives
            </h2>
            <div className="flex items-start gap-4 overflow-x-auto pb-2 scrollbar-none">
              {media.credits.cast.map((actor) => (
                <div key={actor.id} className="flex-shrink-0 w-24 text-center space-y-1.5">
                  <div className="w-16 h-16 mx-auto rounded-full overflow-hidden bg-zinc-800 border-2 border-white/10">
                    <img
                      src={actor.profilePath || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'}
                      alt={actor.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <h5 className="text-[11px] font-bold text-white truncate">{actor.name}</h5>
                    <p className="text-[10px] text-zinc-400 truncate">{actor.character}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* More Like This (Recommendations) */}
        {media.recommendations && media.recommendations.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-white tracking-tight font-sans border-b border-white/5 pb-2">
              More Like This
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {media.recommendations.map((rec) => (
                <div key={rec.id} className="block">
                  <MediaCard media={rec} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Official YouTube Trailer Modal */}
      {showTrailer && trailerId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-2xl animate-fade-in"
          onClick={() => setShowTrailer(false)}
        >
          <div
            className="relative w-full max-w-4xl aspect-video rounded-3xl overflow-hidden shadow-[0_0_60px_rgba(229,9,20,0.3)] border border-white/20 bg-black flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Bar with Movie Name + Official Trailer Badge */}
            <div className="absolute top-4 left-5 z-20 flex items-center gap-2.5 pointer-events-none select-none">
              <div className="px-3 py-1 rounded-full bg-red-600/90 text-white text-[11px] font-bold uppercase tracking-wider shadow-lg flex items-center gap-1.5 backdrop-blur-md">
                <Film className="w-3.5 h-3.5" />
                <span>Official Trailer</span>
              </div>
              <h3 className="text-white text-sm sm:text-base font-bold drop-shadow truncate max-w-sm sm:max-w-md hidden sm:block">
                {media.title}
              </h3>
            </div>

            {/* Close Button */}
            <button
              onClick={() => setShowTrailer(false)}
              className="absolute top-4 right-4 z-20 p-2.5 rounded-full bg-black/80 hover:bg-red-600 text-white transition transform hover:scale-105 cursor-pointer shadow-xl border border-white/15"
              title="Close Trailer (Esc)"
            >
              <X className="w-5 h-5" />
            </button>

            {/* YouTube Player Embed */}
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${trailerId}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1`}
              title={`${media.title} Official Trailer`}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  );
};
