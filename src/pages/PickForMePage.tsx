import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Loader2, ChevronDown, Star } from 'lucide-react';
import { useCinemaStore } from '../store/useCinemaStore';
import { GENRE_OPTIONS, GENRE_MAP_BY_KEY } from '../utils/genres';
import {
  DEFAULT_RECOMMENDER_PREFS,
  MOOD_OPTIONS,
  MOOD_MAP,
  RecommenderCommitment,
  RecommenderEra,
  RecommenderFormat,
  RecommenderPreferences,
  RecommenderStyle,
  ScoredRecommendation,
  generateRecommendations,
} from '../services/recommendationEngine';

const FORMAT_OPTIONS: { value: RecommenderFormat; label: string }[] = [
  { value: 'any', label: 'Anything' },
  { value: 'movie', label: 'Movies' },
  { value: 'tv', label: 'TV Series' },
  { value: 'anime', label: 'Anime' },
  { value: 'kdrama', label: 'K-Drama' },
];

const COMMITMENT_OPTIONS: { value: RecommenderCommitment; label: string }[] = [
  { value: 'any', label: 'Any Length' },
  { value: 'quick', label: 'Quick (< 105m)' },
  { value: 'standard', label: 'Feature Film' },
  { value: 'miniseries', label: 'Mini-Series' },
  { value: 'binge', label: 'Full Binge' },
];

const ERA_OPTIONS: { value: RecommenderEra; label: string }[] = [
  { value: 'any', label: 'Any Era' },
  { value: 'fresh', label: '2024+' },
  { value: 'recent', label: '2018+' },
  { value: 'modern', label: '2010s' },
  { value: 'classic', label: 'Classic' },
];

const STYLE_OPTIONS: { value: RecommenderStyle; label: string }[] = [
  { value: 'balanced', label: 'Best Match' },
  { value: 'crowd_pleaser', label: 'Popular' },
  { value: 'critically_acclaimed', label: 'Acclaimed' },
  { value: 'hidden_gem', label: 'Hidden Gems' },
];

const PRESETS: { id: string; label: string; prefs: RecommenderPreferences }[] = [
  {
    id: 'netflix_chill',
    label: 'Netflix & Chill',
    prefs: {
      ...DEFAULT_RECOMMENDER_PREFS,
      format: 'movie',
      mood: 'romantic',
      genres: ['romance', 'comedy'],
      commitment: 'standard',
      era: 'recent',
      style: 'crowd_pleaser',
    },
  },
  {
    id: 'popcorn',
    label: 'Friday Popcorn',
    prefs: {
      ...DEFAULT_RECOMMENDER_PREFS,
      format: 'movie',
      mood: 'adrenaline',
      genres: ['action', 'thriller'],
      commitment: 'standard',
      era: 'recent',
      style: 'crowd_pleaser',
    },
  },
  {
    id: 'cozy_night',
    label: 'Cozy Night In',
    prefs: {
      ...DEFAULT_RECOMMENDER_PREFS,
      format: 'any',
      mood: 'cozy',
      genres: ['comedy', 'family'],
      style: 'balanced',
    },
  },
  {
    id: 'mindbender',
    label: 'Mind-Bender',
    prefs: {
      ...DEFAULT_RECOMMENDER_PREFS,
      format: 'any',
      mood: 'mindbending',
      genres: ['sci-fi', 'mystery'],
      style: 'critically_acclaimed',
    },
  },
  {
    id: 'late_thriller',
    label: 'Late-Night Thriller',
    prefs: {
      ...DEFAULT_RECOMMENDER_PREFS,
      format: 'movie',
      mood: 'scare',
      genres: ['thriller', 'horror'],
      commitment: 'quick',
      era: 'recent',
      style: 'balanced',
    },
  },
  {
    id: 'binge_weekend',
    label: 'Binge Weekend',
    prefs: {
      ...DEFAULT_RECOMMENDER_PREFS,
      format: 'tv',
      mood: 'dark',
      genres: ['crime', 'drama'],
      commitment: 'binge',
      style: 'critically_acclaimed',
    },
  },
  {
    id: 'quickie',
    label: 'Under 100 Min',
    prefs: {
      ...DEFAULT_RECOMMENDER_PREFS,
      format: 'movie',
      mood: 'feelgood',
      commitment: 'quick',
    },
  },
  {
    id: 'kdrama',
    label: 'K-Drama Fix',
    prefs: {
      ...DEFAULT_RECOMMENDER_PREFS,
      format: 'kdrama',
      mood: 'romantic',
      era: 'recent',
      style: 'crowd_pleaser',
    },
  },
  {
    id: 'anime',
    label: 'Top Anime',
    prefs: {
      ...DEFAULT_RECOMMENDER_PREFS,
      format: 'anime',
      mood: 'epic',
      style: 'critically_acclaimed',
    },
  },
  {
    id: 'gem',
    label: 'Hidden Gems',
    prefs: {
      ...DEFAULT_RECOMMENDER_PREFS,
      format: 'any',
      style: 'hidden_gem',
    },
  },
];

function formatRuntimeOrSeasons(rec: ScoredRecommendation): string {
  const { item } = rec;
  if (item.mediaType === 'movie') {
    const mins = item.runtime;
    if (!mins || mins <= 0) return 'Film';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }
  const seasons = item.numberOfSeasons || 1;
  return `${seasons} ${seasons === 1 ? 'Season' : 'Seasons'}`;
}

export const PickForMePage: React.FC = () => {
  const navigate = useNavigate();
  const { watchHistory, watchlist } = useCinemaStore();

  const [isReady, setIsReady] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [showGenres, setShowGenres] = useState(false);

  const [prefs, setPrefs] = useState<RecommenderPreferences>(DEFAULT_RECOMMENDER_PREFS);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [results, setResults] = useState<ScoredRecommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [shownIds, setShownIds] = useState<number[]>([]);

  const updatePrefs = (
    updater: (prev: RecommenderPreferences) => RecommenderPreferences
  ) => {
    setActivePresetId(null);
    setPrefs(updater);
  };

  // Gentle staged entrance on mount
  useEffect(() => {
    const timer = setTimeout(() => setIsReady(true), 240);
    return () => clearTimeout(timer);
  }, []);

  const handleClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      if (window.history.length > 1) {
        navigate(-1);
      } else {
        navigate('/');
      }
    }, 180);
  };

  // Allow Escape key to close the page (when not inside input)
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  });

  const runMatch = async (
    targetPrefs: RecommenderPreferences,
    excludePreviousIds: number[] = []
  ) => {
    setIsMinimized(true);
    setLoading(true);
    setHasSearched(true);
    try {
      const picks = await generateRecommendations(targetPrefs, {
        watchHistory,
        watchlist,
        excludeIds: excludePreviousIds,
        limit: 6,
      });
      setResults(picks);
      setShownIds((prev) =>
        Array.from(new Set([...excludePreviousIds, ...picks.map((p) => p.item.id), ...prev])).slice(
          0,
          40
        )
      );
    } catch (err) {
      console.error('[PickForMePage] Match error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleGenre = (key: string) => {
    updatePrefs((prev) => ({
      ...prev,
      genres: prev.genres.includes(key)
        ? prev.genres.filter((g) => g !== key)
        : [...prev.genres, key],
    }));
  };

  const handlePresetClick = (preset: (typeof PRESETS)[number]) => {
    setActivePresetId(preset.id);
    setPrefs(preset.prefs);
    setShownIds([]);
    runMatch(preset.prefs, []);
  };

  const handleSkipTopPick = () => {
    if (results.length > 1) {
      const [, ...rest] = results;
      setResults(rest);
    } else {
      runMatch(prefs, shownIds);
    }
  };

  const handleOpenTitle = (rec: ScoredRecommendation) => {
    navigate(`/title/${rec.item.mediaType || 'movie'}/${rec.item.id}`);
  };

  const summaryTokens = useMemo(() => {
    const parts: string[] = [];
    const fmtLabel = FORMAT_OPTIONS.find((f) => f.value === prefs.format)?.label;
    if (fmtLabel && prefs.format !== 'any') parts.push(fmtLabel);
    if (prefs.mood !== 'any') parts.push(MOOD_MAP[prefs.mood].label);
    if (prefs.genres.length > 0) {
      parts.push(
        prefs.genres
          .slice(0, 2)
          .map((g) => GENRE_MAP_BY_KEY[g]?.label || g)
          .join(' + ') + (prefs.genres.length > 2 ? ` +${prefs.genres.length - 2}` : '')
      );
    }
    if (prefs.commitment !== 'any') {
      const len = COMMITMENT_OPTIONS.find((c) => c.value === prefs.commitment)?.label;
      if (len) parts.push(len);
    }
    if (prefs.era !== 'any') {
      const era = ERA_OPTIONS.find((e) => e.value === prefs.era)?.label;
      if (era) parts.push(era);
    }
    if (prefs.style !== 'balanced') {
      const st = STYLE_OPTIONS.find((s) => s.value === prefs.style)?.label;
      if (st) parts.push(st);
    }
    return parts.length > 0 ? parts : ['Open Match'];
  }, [prefs]);

  const topPick = results[0] || null;
  const runnerUps = results.slice(1);

  if (!isReady || isClosing) {
    return (
      <div className="min-h-[82vh] flex flex-col items-center justify-center gap-3 pt-16 animate-fade-in">
        <Loader2 className="w-7 h-7 text-red-500 animate-spin" />
        <p className="text-xs font-medium text-zinc-400 tracking-wide">
          {isClosing ? 'Returning...' : 'Loading matcher...'}
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 sm:px-10 pt-24 pb-16 min-h-[85vh] font-sans space-y-6">
      {/* Header Row with Clean Close Button */}
      <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-4 animate-fade-in">
        <div className="space-y-1">
          <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">
            Recommendation Engine
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Find something to watch
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Choose a few preferences below and we will narrow down the best playable fit.
          </p>
        </div>

        <button
          type="button"
          onClick={handleClose}
          className="w-9 h-9 rounded-full bg-zinc-900/90 hover:bg-zinc-800 border border-white/12 hover:border-white/25 text-zinc-400 hover:text-white flex items-center justify-center transition shrink-0 cursor-pointer"
          title="Close"
          aria-label="Close recommendation page"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Single-Row Scrollable Preset Rail (Google-style compact chips; zero vertical bloat) */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-0.5 animate-fade-in">
        {PRESETS.map((preset) => {
          const active = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handlePresetClick(preset)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap shrink-0 transition cursor-pointer ${
                active
                  ? 'bg-white text-black border-white font-semibold shadow-sm'
                  : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/10 text-zinc-300 hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Preferences Module: Minimizes cleanly once Match is clicked */}
      {isMinimized ? (
        <div className="rounded-2xl bg-[#0d0d13] border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 animate-fade-in">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
            <span className="text-zinc-500 font-medium">Criteria:</span>
            {summaryTokens.map((token) => (
              <span
                key={token}
                className="px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-zinc-200 font-medium"
              >
                {token}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsMinimized(false)}
              className="px-3.5 py-1.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-white/12 text-xs font-semibold text-zinc-200 hover:text-white transition cursor-pointer"
            >
              Edit preferences
            </button>
            <button
              type="button"
              onClick={() => runMatch(prefs, shownIds)}
              disabled={loading}
              className="px-3.5 py-1.5 rounded-full bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-xs font-semibold text-red-300 hover:text-white transition cursor-pointer disabled:opacity-50"
            >
              Refresh
            </button>
          </div>
        </div>
      ) : (
        <div
          style={{ animationDelay: '70ms' }}
          className="opacity-0 animate-fade-in space-y-5"
        >
          {/* Calm Preferences Card */}
          <div className="rounded-2xl bg-[#0d0d13] border border-white/10 p-5 sm:p-6 space-y-6">
            {/* Format */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-400">Format</label>
              <div className="flex flex-wrap gap-2">
                {FORMAT_OPTIONS.map((opt) => {
                  const active = prefs.format === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updatePrefs((p) => ({ ...p, format: opt.value }))}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                        active
                          ? 'bg-white text-black border-white'
                          : 'bg-zinc-900/70 hover:bg-zinc-800 border-white/10 text-zinc-300 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mood */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-400">Mood</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {MOOD_OPTIONS.map((mood) => {
                  const active = prefs.mood === mood.key;
                  return (
                    <button
                      key={mood.key}
                      type="button"
                      onClick={() => updatePrefs((p) => ({ ...p, mood: mood.key }))}
                      className={`px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-red-600/15 border-red-500/60 text-white'
                          : 'bg-white/[0.02] hover:bg-white/[0.05] border-white/8 text-zinc-300'
                      }`}
                    >
                      <div className="text-xs font-semibold text-white">{mood.label}</div>
                      <div className="text-[11px] text-zinc-400 line-clamp-1 mt-0.5">
                        {mood.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Length, Era, Style */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2 border-t border-white/6">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-zinc-400">Length</label>
                <div className="flex flex-wrap gap-1.5">
                  {COMMITMENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updatePrefs((p) => ({ ...p, commitment: opt.value }))}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                        prefs.commitment === opt.value
                          ? 'bg-white text-black border-white'
                          : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/10 text-zinc-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-zinc-400">Era</label>
                <div className="flex flex-wrap gap-1.5">
                  {ERA_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updatePrefs((p) => ({ ...p, era: opt.value }))}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                        prefs.era === opt.value
                          ? 'bg-white text-black border-white'
                          : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/10 text-zinc-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-zinc-400">Style</label>
                <div className="flex flex-wrap gap-1.5">
                  {STYLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updatePrefs((p) => ({ ...p, style: opt.value }))}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                        prefs.style === opt.value
                          ? 'bg-white text-black border-white'
                          : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/10 text-zinc-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Optional Specific Genres (Collapsed by default to keep UI calm) */}
            <div className="pt-2 border-t border-white/6 space-y-2.5">
              <button
                type="button"
                onClick={() => setShowGenres((s) => !s)}
                className="text-xs font-medium text-zinc-400 hover:text-white flex items-center gap-1.5 transition cursor-pointer"
              >
                <span>
                  Specific genres
                  {prefs.genres.length > 0 ? ` (${prefs.genres.length} selected)` : ' (optional)'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    showGenres ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showGenres && (
                <div className="flex flex-wrap gap-1.5 pt-1 animate-fade-in">
                  {GENRE_OPTIONS.map((g) => {
                    const active = prefs.genres.includes(g.key);
                    return (
                      <button
                        key={g.key}
                        type="button"
                        onClick={() => handleToggleGenre(g.key)}
                        className={`px-2.5 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                          active
                            ? 'bg-red-600/20 border-red-500/60 text-white'
                            : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/10 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {g.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-white/8">
              <label className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={prefs.excludeWatched}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, excludeWatched: e.target.checked }))
                  }
                  className="accent-red-600 rounded cursor-pointer"
                />
                <span>Skip titles already in Continue Watching</span>
              </label>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setActivePresetId(null);
                    setPrefs(DEFAULT_RECOMMENDER_PREFS);
                    setShownIds([]);
                  }}
                  className="px-4 py-2 rounded-full text-xs font-medium text-zinc-400 hover:text-white transition cursor-pointer"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShownIds([]);
                    runMatch(prefs, []);
                  }}
                  disabled={loading}
                  className="btn-cinema-red text-white font-semibold text-xs sm:text-sm px-6 py-2.5 rounded-full transition transform hover:scale-[1.02] active:scale-95 cursor-pointer disabled:opacity-60"
                >
                  Find Perfect Match
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Results / Loading Spinner */}
      {loading ? (
        <div className="rounded-2xl bg-[#0d0d13] border border-white/10 py-20 flex flex-col items-center justify-center gap-3 animate-fade-in">
          <Loader2 className="w-7 h-7 text-red-500 animate-spin" />
          <p className="text-sm font-semibold text-white">Finding your best match...</p>
          <p className="text-xs text-zinc-400">
            Checking ratings, runtimes, and playable availability
          </p>
        </div>
      ) : hasSearched && topPick ? (
        <div className="space-y-8">
          {/* #1 Top Pick Card */}
          <div className="relative rounded-2xl overflow-hidden border border-white/12 bg-[#09090e] shadow-2xl animate-fade-in">
            <div className="relative min-h-[340px] sm:min-h-[390px] flex items-end p-6 sm:p-8">
              <img
                src={topPick.item.backdropPath || topPick.item.posterPath}
                alt={topPick.item.title}
                className="absolute inset-0 w-full h-full object-cover object-[center_25%] brightness-[0.88] contrast-[1.05]"
              />
              <div className="absolute inset-y-0 left-0 w-full md:w-[68%] bg-[linear-gradient(90deg,rgba(7,7,10,0.95)_0%,rgba(7,7,10,0.78)_54%,transparent_100%)]" />
              <div className="absolute inset-0 bg-[linear-gradient(0deg,#07070a_0%,rgba(7,7,10,0.45)_38%,transparent_75%)]" />

              <div className="relative z-10 max-w-xl space-y-3.5">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
                    {topPick.matchPercent}% Match
                  </span>
                  <span className="text-zinc-300 uppercase tracking-wider font-mono text-[10px]">
                    Top Recommendation
                  </span>
                </div>

                <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
                  {topPick.item.title}
                </h2>

                <div className="flex flex-wrap items-center gap-2.5 text-xs text-zinc-200 font-medium [text-shadow:0_2px_8px_rgba(0,0,0,0.9)]">
                  <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {topPick.item.voteAverage}
                  </span>
                  <span>·</span>
                  <span>
                    {topPick.item.releaseDate ? topPick.item.releaseDate.slice(0, 4) : '2026'}
                  </span>
                  <span>·</span>
                  <span>{formatRuntimeOrSeasons(topPick)}</span>
                  <span>·</span>
                  <span className="uppercase text-[11px] text-zinc-300">
                    {topPick.item.mediaType === 'movie'
                      ? 'Movie'
                      : topPick.item.mediaType === 'anime'
                      ? 'Anime'
                      : 'Series'}
                  </span>
                </div>

                {topPick.reasons.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {topPick.reasons.slice(0, 3).map((reason) => (
                      <span
                        key={reason}
                        className="px-2.5 py-0.5 rounded-full bg-black/60 border border-white/12 text-[11px] text-zinc-200"
                      >
                        {reason}
                      </span>
                    ))}
                  </div>
                )}

                <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed line-clamp-3 [text-shadow:0_2px_10px_rgba(0,0,0,0.95)]">
                  {topPick.item.overview}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleOpenTitle(topPick)}
                    className="btn-cinema-red text-white font-semibold text-xs sm:text-sm px-6 py-2.5 rounded-full transition transform hover:scale-[1.02] active:scale-95 cursor-pointer"
                  >
                    Open Movie Page
                  </button>
                  <button
                    type="button"
                    onClick={handleSkipTopPick}
                    className="px-5 py-2.5 rounded-full bg-zinc-900/90 hover:bg-zinc-800 border border-white/15 text-zinc-200 hover:text-white text-xs sm:text-sm font-medium transition cursor-pointer"
                  >
                    {runnerUps.length > 0 ? 'Try Another' : 'Fresh Batch'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Runner-up Recommendations (staggered gently after #1) */}
          {runnerUps.length > 0 && (
            <div
              style={{ animationDelay: '120ms' }}
              className="opacity-0 animate-fade-in space-y-3"
            >
              <h3 className="text-sm font-semibold text-zinc-300">More matches</h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
                {runnerUps.map((rec, idx) => (
                  <button
                    key={`${rec.item.mediaType}-${rec.item.id}`}
                    type="button"
                    onClick={() => handleOpenTitle(rec)}
                    style={{ animationDelay: `${160 + idx * 50}ms` }}
                    className="opacity-0 animate-fade-in group text-left rounded-xl overflow-hidden bg-zinc-900/70 hover:bg-zinc-900 border border-white/10 hover:border-white/25 transition-all flex flex-col cursor-pointer"
                  >
                    <div className="relative aspect-[2/3] w-full overflow-hidden bg-zinc-950">
                      <img
                        src={rec.item.posterPath || rec.item.backdropPath}
                        alt={rec.item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/25" />

                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/75 border border-white/15 text-[10px] font-semibold text-emerald-300">
                        {rec.matchPercent}%
                      </span>

                      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[11px] text-zinc-200 font-mono">
                        <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
                          <Star className="w-3 h-3 fill-current" />
                          {rec.item.voteAverage}
                        </span>
                        <span>{formatRuntimeOrSeasons(rec)}</span>
                      </div>
                    </div>

                    <div className="p-2.5 space-y-0.5">
                      <h4 className="text-xs font-semibold text-white group-hover:text-red-400 transition line-clamp-1">
                        {rec.item.title}
                      </h4>
                      {rec.reasons[0] && (
                        <p className="text-[11px] text-zinc-400 line-clamp-1">{rec.reasons[0]}</p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : hasSearched ? (
        <div className="rounded-2xl bg-[#0d0d13] border border-white/10 py-14 px-6 text-center space-y-3 animate-fade-in">
          <p className="text-sm font-semibold text-white">No matches found for that combination</p>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Try relaxing Era or extra genres and run again.
          </p>
          <button
            type="button"
            onClick={() => setIsMinimized(false)}
            className="px-5 py-2 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white transition cursor-pointer"
          >
            Edit preferences
          </button>
        </div>
      ) : null}
    </div>
  );
};

export default PickForMePage;
