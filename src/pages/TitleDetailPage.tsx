import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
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
  Loader2,
} from 'lucide-react';
import { MediaItem, Episode, StreamSource, TrailerVideo } from '../types/cinema';
import { tmdb } from '../services/tmdb';
import { streamResolver } from '../services/streamResolver';
import { useCinemaStore } from '../store/useCinemaStore';
import { MediaCard } from '../components/MediaCard';
import { SeasonDropdown } from '../components/SeasonDropdown';
import { ShareSuggestModal } from '../components/ShareSuggestModal';
import { genreNameToKey } from '../utils/genres';
import {
  isComingSoon,
  isUnreleasedDate,
  formatReleaseDateLabel,
  formatShortReleaseDate,
  getComingSoonLabel,
  getComingSoonPillLabel,
} from '../utils/mediaStatus';

function extractYouTubeId(url?: string): string {
  if (!url) return '';
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );
  if (match && match[1]) return match[1];
  if (url.length === 11 && !url.includes('/') && !url.includes('.')) return url;
  return '';
}

export const TitleDetailPage: React.FC = () => {
  const { type, id } = useParams<{ type?: string; id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    openPlayer,
    addToWatchlist,
    removeFromWatchlist,
    isInWatchlist,
    settings,
    getProgress,
  } = useCinemaStore();

  const urlSeason = Number(searchParams.get('season')) || 0;
  const urlEpisode = Number(searchParams.get('episode')) || 0;

  const [media, setMedia] = useState<MediaItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSeason, setSelectedSeason] = useState(urlSeason > 0 ? urlSeason : 1);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [expandOverview, setExpandOverview] = useState(false);

  // Trailer Modal State
  const [verifiedTrailers, setVerifiedTrailers] = useState<TrailerVideo[]>([]);
  const [showTrailer, setShowTrailer] = useState(false);
  const [trailerFrameLoaded, setTrailerFrameLoaded] = useState(false);
  const verifiedForIdRef = useRef<number | null>(null);

  const mediaId = Number(id);
  const mediaType: 'movie' | 'tv' | 'anime' = (type as any) || 'movie';

  // Fetch Media Details on Mount
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setShowTrailer(false);
    setVerifiedTrailers([]);
    setExpandOverview(false);
    verifiedForIdRef.current = null;
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const saved = getProgress(mediaId);
    setSelectedSeason(urlSeason > 0 ? urlSeason : saved?.season || 1);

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

  // Fetch multi-language & embed-verified trailers once per loaded title
  useEffect(() => {
    if (!media || verifiedForIdRef.current === media.id) return;
    verifiedForIdRef.current = media.id;

    let isMounted = true;
    const seed = media.trailers?.length
      ? media.trailers
      : extractYouTubeId(media.trailerUrl)
      ? [
          {
            key: extractYouTubeId(media.trailerUrl),
            name: 'Official Trailer',
            type: 'Trailer',
            official: true,
          },
        ]
      : [];

    if (seed.length > 0) {
      setVerifiedTrailers(seed);
    }

    tmdb.getVerifiedTrailers(media.mediaType, media.id, seed).then((verified) => {
      if (isMounted) {
        setVerifiedTrailers(verified);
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

  // Reset iframe spinner when trailer modal opens
  useEffect(() => {
    if (showTrailer) {
      setTrailerFrameLoaded(false);
    }
  }, [showTrailer]);

  const inWatchlist = media ? isInWatchlist(media.id) : false;
  const comingSoon = isComingSoon(media);
  const savedProgress = media ? getProgress(media.id) : undefined;
  const bookmarkedSeason = urlSeason > 0 ? urlSeason : savedProgress?.season || 1;
  const bookmarkedEpisode = urlEpisode > 0 ? urlEpisode : savedProgress?.episode || 0;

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


  const handlePlayNow = async (episode?: Episode, stream?: StreamSource) => {
    if (!media || comingSoon) return;
    if (episode && isUnreleasedDate(episode.airDate)) return;
    const isSeries = media.mediaType !== 'movie';
    const seasonToPlay = episode ? selectedSeason : bookmarkedSeason;
    const epNum = episode
      ? episode.episodeNumber
      : isSeries
      ? bookmarkedEpisode > 0
        ? bookmarkedEpisode
        : 1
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
        <div className="flex flex-col items-center gap-3 animate-fade-in">
          <Loader2 className="w-7 h-7 text-red-500 animate-spin" />
          <p className="text-xs font-medium text-zinc-400">Loading title details...</p>
        </div>
      </div>
    );
  }

  if (!media) {
    return (
      <div className="min-h-screen bg-[#07070a] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <Film className="w-10 h-10 text-red-500 mb-3" />
        <h2 className="text-xl font-bold text-white mb-2">Unable to load title</h2>
        <p className="text-xs text-zinc-400 mb-5">Please check your connection and try again.</p>
        <button
          onClick={() => navigate('/')}
          className="btn-cinema-red text-white px-6 py-2.5 rounded-full font-semibold text-xs cursor-pointer"
        >
          Return to Browse
        </button>
      </div>
    );
  }

  const backdrop = media.backdropPath || media.posterPath;
  const poster = media.posterPath || media.backdropPath;
  const seasonsCount = media.numberOfSeasons || 1;
  const activeTrailer = verifiedTrailers[0] || null;
  const trailerEmbedSrc = activeTrailer
    ? `https://www.youtube.com/embed/${activeTrailer.key}?autoplay=1&rel=0&playsinline=1`
    : '';

  return (
    <div className="min-h-screen bg-[#07070a] text-zinc-100 pb-20 font-sans select-none animate-fade-in">
      {/* 1. Editorial Hero Banner with Framed Poster */}
      <div className="relative w-full min-h-[540px] sm:h-[68vh] max-h-[680px] flex items-end px-6 sm:px-12 lg:px-16 pt-28 pb-10 overflow-hidden">
        {/* Backdrop */}
        <div className="absolute inset-0 pointer-events-none select-none">
          <img
            src={backdrop}
            alt={media.title}
            className="w-full h-full object-cover object-[center_20%] filter brightness-[0.82] contrast-[1.06] saturate-[1.05]"
          />
          <div className="absolute inset-y-0 left-0 w-full md:w-[68%] bg-[linear-gradient(90deg,rgba(7,7,10,0.96)_0%,rgba(7,7,10,0.78)_48%,rgba(7,7,10,0.2)_82%,transparent_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(0deg,#07070a_0%,rgba(7,7,10,0.55)_28%,transparent_65%)]" />
          <div className="absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-[#07070a]/75 to-transparent" />
        </div>

        {/* Hero Foreground Container */}
        <div className="relative z-10 max-w-7xl w-full mx-auto flex items-end gap-7 lg:gap-9">
          {/* Desktop Framed Poster */}
          <div className="hidden md:block w-44 lg:w-52 aspect-[2/3] rounded-2xl overflow-hidden bg-zinc-900 border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.9)] shrink-0">
            <img src={poster} alt={media.title} className="w-full h-full object-cover" />
          </div>

          {/* Title, Metadata, Synopsis & Actions */}
          <div className="max-w-3xl space-y-4">
            {/* Metadata Strip (only real fields) */}
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              {(!comingSoon || media.voteAverage > 0) && (
                <span className="inline-flex items-center gap-1 text-amber-400 bg-black/65 border border-white/12 px-2.5 py-0.5 rounded-full font-bold text-[11px] backdrop-blur-md">
                  <Star className="w-3 h-3 fill-current" />
                  {media.voteAverage}
                </span>
              )}

              <span className="font-mono text-zinc-200 bg-black/65 border border-white/12 px-2.5 py-0.5 rounded-full text-[11px] backdrop-blur-md">
                {comingSoon
                  ? formatReleaseDateLabel(media.releaseDate)
                  : media.releaseDate && media.releaseDate !== 'N/A'
                  ? media.releaseDate.slice(0, 4)
                  : '2026'}
              </span>

              {comingSoon && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {getComingSoonPillLabel(media)}
                </span>
              )}

              <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-zinc-200 border border-white/15 text-[10px] font-bold uppercase tracking-wider">
                {media.mediaType === 'movie'
                  ? 'Movie'
                  : media.mediaType === 'anime'
                  ? `Anime · ${seasonsCount} ${seasonsCount === 1 ? 'Season' : 'Seasons'}`
                  : `${seasonsCount} ${seasonsCount === 1 ? 'Season' : 'Seasons'}`}
              </span>

              {media.runtime && media.runtime > 0 && (
                <span className="text-zinc-200 inline-flex items-center gap-1 text-xs font-medium [text-shadow:0_2px_8px_rgba(0,0,0,0.9)]">
                  <Clock className="w-3.5 h-3.5 text-zinc-400" />
                  {media.runtime >= 60
                    ? `${Math.floor(media.runtime / 60)}h ${media.runtime % 60}m`
                    : `${media.runtime}m`}
                </span>
              )}

              {media.originalLanguage && (
                <span className="px-2 py-0.5 rounded bg-black/55 border border-white/10 text-zinc-300 text-[10px] font-mono uppercase">
                  {media.originalLanguage}
                </span>
              )}
            </div>

            {/* Title & Tagline */}
            <div className="space-y-1.5">
              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-[1.06] drop-shadow-xl">
                {media.title}
              </h1>
              {media.tagline && (
                <p className="text-xs sm:text-sm italic text-zinc-300/90 [text-shadow:0_2px_8px_rgba(0,0,0,0.9)]">
                  &ldquo;{media.tagline}&rdquo;
                </p>
              )}
            </div>

            {/* Clickable Genre Pills */}
            {media.genres && media.genres.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {media.genres.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => navigate(`/search?genres=${encodeURIComponent(genreNameToKey(genre))}`)}
                    className="px-2.5 py-0.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-[11px] font-medium text-zinc-200 transition cursor-pointer"
                  >
                    {genre}
                  </button>
                ))}
              </div>
            )}

            {/* Overview */}
            <div className="max-w-2xl">
              <p
                className={`text-zinc-200 text-xs sm:text-sm leading-relaxed [text-shadow:0_2px_10px_rgba(0,0,0,0.9)] ${
                  expandOverview ? '' : 'line-clamp-3'
                }`}
              >
                {media.overview}
              </p>
              {media.overview && media.overview.length > 200 && (
                <button
                  type="button"
                  onClick={() => setExpandOverview((v) => !v)}
                  className="text-[11px] font-semibold text-zinc-400 hover:text-white mt-1 cursor-pointer"
                >
                  {expandOverview ? 'Show less' : 'Read more'}
                </button>
              )}
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {comingSoon ? (
                <button
                  type="button"
                  disabled
                  className="px-6 py-2.5 rounded-full bg-zinc-900/90 border border-amber-500/40 text-amber-300 font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-not-allowed opacity-90 shadow-lg"
                  title="This title has not been released digitally yet"
                >
                  <Calendar className="w-4 h-4" />
                  <span>{getComingSoonLabel(media)}</span>
                </button>
              ) : (
                <button
                  onClick={() => handlePlayNow()}
                  className="btn-cinema-red text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-full inline-flex items-center gap-2 shadow-xl shadow-red-950/60 hover:scale-[1.03] active:scale-95 transition cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                  {media.mediaType !== 'movie' && bookmarkedEpisode > 0
                    ? `Watch S${bookmarkedSeason}:E${bookmarkedEpisode}`
                    : 'Watch Now'}
                </button>
              )}

              {activeTrailer && (
                <button
                  onClick={() => setShowTrailer(true)}
                  className="px-5 py-2.5 rounded-full border border-white/15 bg-white/[0.08] hover:bg-white/[0.15] backdrop-blur-md text-xs sm:text-sm font-semibold inline-flex items-center gap-2 text-white transition hover:scale-[1.03] active:scale-95 cursor-pointer shadow-lg"
                  title={`Watch Official Trailer for ${media.title}`}
                >
                  <Film className="w-4 h-4 text-zinc-200" />
                  <span>Watch Trailer</span>
                </button>
              )}

              <button
                onClick={() => (inWatchlist ? removeFromWatchlist(media.id) : addToWatchlist(media))}
                className={`px-4 py-2.5 rounded-full border backdrop-blur-md text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                  inWatchlist
                    ? 'bg-red-600/20 border-red-500/60 text-white'
                    : 'bg-zinc-900/80 hover:bg-zinc-800 border-white/12 text-zinc-200 hover:text-white'
                }`}
              >
                {inWatchlist ? <Check className="w-3.5 h-3.5 text-red-400" /> : <Plus className="w-3.5 h-3.5" />}
                {inWatchlist ? 'In My List' : 'My List'}
              </button>

              <button
                onClick={() => setShowShareModal(true)}
                className="p-2.5 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-white/12 text-zinc-300 hover:text-white transition cursor-pointer"
                title="Suggest to a friend or share"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Body */}
      <div className="max-w-7xl mx-auto px-6 sm:px-12 space-y-10 pt-6">
        {/* Episode & Season Browser (For Series & Anime) */}
        {media.mediaType !== 'movie' && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/8 pb-3">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                  Episodes
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Select any released episode to start playing
                </p>
              </div>

              <SeasonDropdown
                seasonsCount={seasonsCount}
                selectedSeason={selectedSeason}
                onSelectSeason={setSelectedSeason}
                align="right"
              />
            </div>

            {loadingEpisodes ? (
              <div className="py-10 flex items-center justify-center gap-2 text-zinc-400 text-xs">
                <Loader2 className="w-4 h-4 animate-spin text-red-500" />
                <span>Loading episodes...</span>
              </div>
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
                      className={`group p-3.5 rounded-2xl border transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                        epUpcoming
                          ? 'bg-zinc-900/25 border-white/5 opacity-70 cursor-not-allowed'
                          : isBookmarkedEp
                          ? 'bg-red-950/20 hover:bg-red-950/30 border-red-500/50 cursor-pointer'
                          : 'bg-[#0d0d13] hover:bg-[#13131c] border-white/8 hover:border-white/20 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-start gap-4 flex-1 min-w-0">
                        {/* Episode Still */}
                        <div className="relative w-32 sm:w-40 aspect-video rounded-xl overflow-hidden bg-zinc-900 flex-shrink-0 border border-white/8">
                          <img
                            src={ep.stillPath || backdrop}
                            alt={ep.name}
                            className={`w-full h-full object-cover transition duration-300 ${
                              epUpcoming ? 'grayscale-[40%]' : 'group-hover:scale-105'
                            }`}
                          />
                          {!epUpcoming && (
                            <div className="absolute inset-0 bg-black/25 group-hover:bg-black/10 flex items-center justify-center transition">
                              <div className="p-2 rounded-full btn-cinema-red text-white opacity-0 group-hover:opacity-100 transition transform scale-75 group-hover:scale-100 shadow-lg">
                                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Episode Metadata */}
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-mono font-bold text-red-500">
                              E{String(ep.episodeNumber).padStart(2, '0')}
                            </span>
                            <h4
                              className={`text-sm font-bold text-white transition ${
                                !epUpcoming ? 'group-hover:text-red-400' : ''
                              }`}
                            >
                              {ep.name}
                            </h4>
                            {epUpcoming && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[10px] font-semibold inline-flex items-center gap-1">
                                <Calendar className="w-2.5 h-2.5" />
                                {ep.airDate
                                  ? `Airs ${formatShortReleaseDate(ep.airDate)}`
                                  : 'Coming Soon'}
                              </span>
                            )}
                            {isBookmarkedEp && (
                              <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold uppercase tracking-wider">
                                Last Watched
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                            {ep.overview}
                          </p>
                          <div className="flex items-center gap-2.5 text-[11px] text-zinc-500 font-mono">
                            {ep.runtime && <span>{ep.runtime}m</span>}
                            {ep.airDate && <span>· {ep.airDate}</span>}
                          </div>
                        </div>
                      </div>

                      {!epUpcoming && (
                        <div className="hidden sm:flex items-center text-xs font-semibold text-zinc-400 group-hover:text-white transition pr-2 shrink-0">
                          Play
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Cast Portrait Strip (Click any actor to view bio & filmography) */}
        {media.credits?.cast && media.credits.cast.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-white tracking-tight border-b border-white/8 pb-2.5">
              Top Cast
            </h2>
            <div className="flex items-stretch gap-3.5 overflow-x-auto pb-2 scrollbar-none">
              {media.credits.cast.map((actor) => (
                <button
                  type="button"
                  key={actor.id}
                  onClick={() => navigate(`/person/${actor.id}`)}
                  className="group flex-shrink-0 w-28 sm:w-32 text-left rounded-xl overflow-hidden bg-[#0d0d13] hover:bg-[#14141e] border border-white/8 hover:border-red-500/50 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className="relative aspect-[3/4] w-full bg-zinc-900 overflow-hidden">
                    {actor.profilePath ? (
                      <img
                        src={actor.profilePath}
                        alt={actor.name}
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-zinc-900 text-zinc-500 text-xl font-bold">
                        {actor.name?.charAt(0) || '?'}
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#0d0d13] to-transparent" />
                  </div>
                  <div className="p-2.5 pt-1 space-y-0.5">
                    <h5 className="text-xs font-semibold text-white group-hover:text-red-400 transition truncate">
                      {actor.name}
                    </h5>
                    <p className="text-[11px] text-zinc-400 truncate">{actor.character}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* More Like This */}
        {media.recommendations && media.recommendations.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-white tracking-tight border-b border-white/8 pb-2.5">
              More Like This
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {media.recommendations.map((rec) => (
                <MediaCard key={rec.id} media={rec} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Clean Full-Viewport Portaled YouTube Trailer Lightbox */}
      {showTrailer &&
        activeTrailer &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-8 bg-black/92 backdrop-blur-2xl animate-fade-in"
            onClick={() => setShowTrailer(false)}
          >
            <div
              className="relative w-full max-w-5xl max-h-[85vh] aspect-video"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Minimal Floating Top Bar Outside/Above Player Edge */}
              <div className="absolute -top-11 left-0 right-0 flex items-center justify-between gap-3 px-1">
                <p className="text-xs sm:text-sm font-semibold text-zinc-200 truncate">
                  {media.title} &mdash; Official Trailer
                </p>
                <button
                  type="button"
                  onClick={() => setShowTrailer(false)}
                  className="w-8 h-8 rounded-full bg-zinc-900/90 hover:bg-red-600 border border-white/20 text-zinc-200 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
                  title="Close Trailer (Esc)"
                  aria-label="Close trailer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Clean Full-Bleed 16:9 YouTube Player */}
              <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-[0_30px_90px_rgba(0,0,0,0.98)] border border-white/15 bg-black">
                {!trailerFrameLoaded && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 text-zinc-400 pointer-events-none">
                    <Loader2 className="w-7 h-7 text-red-500 animate-spin" />
                    <span className="text-xs font-medium">Loading trailer...</span>
                  </div>
                )}

                <iframe
                  key={activeTrailer.key}
                  src={trailerEmbedSrc}
                  title={`${media.title} Official Trailer`}
                  className="relative z-10 w-full h-full border-0"
                  referrerPolicy="strict-origin-when-cross-origin"
                  onLoad={() => setTrailerFrameLoaded(true)}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            </div>
          </div>,
          document.body
        )}

      {media && (
        <ShareSuggestModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          media={media}
        />
      )}
    </div>
  );
};
