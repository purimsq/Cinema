import { MediaItem, WatchProgress } from '../types/cinema';
import { tmdb } from './tmdb';
import { GENRE_MAP_BY_KEY } from '../utils/genres';
import { getTodayIsoDate, isComingSoon } from '../utils/mediaStatus';

export type RecommenderFormat = 'any' | 'movie' | 'tv' | 'anime' | 'kdrama';

export type RecommenderMood =
  | 'any'
  | 'adrenaline'
  | 'mindbending'
  | 'feelgood'
  | 'dark'
  | 'epic'
  | 'cozy'
  | 'romantic'
  | 'scare';

export type RecommenderCommitment =
  | 'any'
  | 'quick'
  | 'standard'
  | 'miniseries'
  | 'binge';

export type RecommenderEra = 'any' | 'fresh' | 'recent' | 'modern' | 'classic';

export type RecommenderStyle =
  | 'balanced'
  | 'crowd_pleaser'
  | 'hidden_gem'
  | 'critically_acclaimed';

export interface RecommenderPreferences {
  format: RecommenderFormat;
  mood: RecommenderMood;
  genres: string[];
  commitment: RecommenderCommitment;
  era: RecommenderEra;
  style: RecommenderStyle;
  excludeWatched: boolean;
}

export const DEFAULT_RECOMMENDER_PREFS: RecommenderPreferences = {
  format: 'any',
  mood: 'any',
  genres: [],
  commitment: 'any',
  era: 'any',
  style: 'balanced',
  excludeWatched: true,
};

export interface MoodDefinition {
  key: RecommenderMood;
  label: string;
  subtitle: string;
  movieGenres: number[];
  tvGenres: number[];
  genreKeys: string[];
  boostKeywords: string[];
}

export const MOOD_OPTIONS: MoodDefinition[] = [
  {
    key: 'any',
    label: 'Surprise / Open',
    subtitle: 'Best overall picks across all vibes',
    movieGenres: [],
    tvGenres: [],
    genreKeys: [],
    boostKeywords: [],
  },
  {
    key: 'adrenaline',
    label: 'Adrenaline & Thrills',
    subtitle: 'High-stakes action, heists & fast pacing',
    movieGenres: [28, 53, 80],
    tvGenres: [10759, 80, 9648],
    genreKeys: ['action', 'thriller', 'crime'],
    boostKeywords: ['chase', 'assassin', 'heist', 'mission', 'war', 'agent'],
  },
  {
    key: 'mindbending',
    label: 'Mind-Bending',
    subtitle: 'Twists, mysteries, sci-fi & psychological',
    movieGenres: [878, 9648, 53],
    tvGenres: [10765, 9648, 18],
    genreKeys: ['sci-fi', 'mystery', 'thriller'],
    boostKeywords: ['time', 'memory', 'simulation', 'truth', 'secret', 'future', 'parallel'],
  },
  {
    key: 'feelgood',
    label: 'Feel-Good & Laughs',
    subtitle: 'Upbeat comedies, warmth & fun energy',
    movieGenres: [35, 12, 10751],
    tvGenres: [35, 10751, 16],
    genreKeys: ['comedy', 'adventure', 'family'],
    boostKeywords: ['friend', 'trip', 'comedy', 'musical', 'together', 'celebrat'],
  },
  {
    key: 'dark',
    label: 'Dark & Gritty',
    subtitle: 'Crime syndicates, noir & intense drama',
    movieGenres: [80, 18, 53],
    tvGenres: [80, 18, 9648],
    genreKeys: ['crime', 'drama', 'thriller'],
    boostKeywords: ['murder', 'cartel', 'detective', 'corruption', 'gang', 'revenge'],
  },
  {
    key: 'epic',
    label: 'Emotional & Epic',
    subtitle: 'Sweeping worlds, history & deep stories',
    movieGenres: [18, 12, 14, 36],
    tvGenres: [18, 10765, 10768],
    genreKeys: ['drama', 'adventure', 'fantasy', 'history'],
    boostKeywords: ['kingdom', 'empire', 'journey', 'destiny', 'legend', 'battle'],
  },
  {
    key: 'cozy',
    label: 'Cozy & Easy Watch',
    subtitle: 'Comfort animation, light adventure & charm',
    movieGenres: [16, 10751, 35],
    tvGenres: [16, 35, 10751],
    genreKeys: ['animation', 'comedy', 'family'],
    boostKeywords: ['magic', 'town', 'family', 'home', 'heart', 'dream'],
  },
  {
    key: 'romantic',
    label: 'Romance & Chemistry',
    subtitle: 'Love stories, heartbreak & chemistry',
    movieGenres: [10749, 18, 35],
    tvGenres: [18, 35],
    genreKeys: ['romance', 'drama', 'comedy'],
    boostKeywords: ['love', 'heart', 'marriage', 'affair', 'destined', 'couple'],
  },
  {
    key: 'scare',
    label: 'Horror & Chills',
    subtitle: 'Supernatural dread, tension & scares',
    movieGenres: [27, 53, 9648],
    tvGenres: [9648, 10765, 80],
    genreKeys: ['horror', 'thriller', 'mystery'],
    boostKeywords: ['haunt', 'curse', 'demon', 'nightmare', 'survival', 'evil', 'terror'],
  },
];

export const MOOD_MAP: Record<RecommenderMood, MoodDefinition> = Object.fromEntries(
  MOOD_OPTIONS.map((m) => [m.key, m])
) as Record<RecommenderMood, MoodDefinition>;

export interface ScoredRecommendation {
  item: MediaItem;
  matchPercent: number;
  score: number;
  reasons: string[];
}

interface TasteProfile {
  genreWeights: Map<number, number>;
  languageWeights: Map<string, number>;
  hasHistory: boolean;
}

function buildTasteProfile(
  watchHistory: WatchProgress[],
  watchlist: MediaItem[],
  knownPool: MediaItem[]
): TasteProfile {
  const genreWeights = new Map<number, number>();
  const languageWeights = new Map<string, number>();

  const bump = (item: Pick<MediaItem, 'genreIds' | 'originalLanguage'>, weight: number) => {
    for (const gid of item.genreIds || []) {
      genreWeights.set(gid, (genreWeights.get(gid) || 0) + weight);
    }
    if (item.originalLanguage) {
      const lang = item.originalLanguage.toLowerCase();
      languageWeights.set(lang, (languageWeights.get(lang) || 0) + weight);
    }
  };

  for (const item of watchlist) {
    bump(item, 2);
  }

  const knownById = new Map(knownPool.map((m) => [m.id, m]));
  for (const entry of watchHistory) {
    const match = knownById.get(entry.mediaId);
    if (match) bump(match, 1.5);
  }

  return {
    genreWeights,
    languageWeights,
    hasHistory: genreWeights.size > 0 || languageWeights.size > 0,
  };
}

function getEraRange(era: RecommenderEra, today: string): { gte?: string; lte: string } {
  switch (era) {
    case 'fresh':
      return { gte: '2024-01-01', lte: today };
    case 'recent':
      return { gte: '2018-01-01', lte: today };
    case 'modern':
      return { gte: '2010-01-01', lte: '2019-12-31' };
    case 'classic':
      return { lte: '2009-12-31' };
    case 'any':
    default:
      return { lte: today };
  }
}

function bayesianRating(voteAverage: number, voteCount: number): number {
  const m = 600; // confidence prior
  const C = 6.9; // catalog mean
  const v = Math.max(0, voteCount);
  return (v / (v + m)) * voteAverage + (m / (v + m)) * C;
}

function scoreCandidate(
  item: MediaItem,
  prefs: RecommenderPreferences,
  taste: TasteProfile
): { score: number; reasons: string[]; targetGenreHits: number } {
  const reasons: string[] = [];
  let score = 0;
  const ids = item.genreIds || [];
  const moodDef = MOOD_MAP[prefs.mood];
  const isMovie = item.mediaType === 'movie';
  const lang = (item.originalLanguage || '').toLowerCase();

  // 1. Format fit (0-18)
  if (prefs.format === 'anime') {
    if (item.mediaType === 'anime' || (ids.includes(16) && lang === 'ja')) {
      score += 18;
    } else {
      score -= 40;
    }
  } else if (prefs.format === 'kdrama') {
    if (item.mediaType !== 'movie' && lang === 'ko') {
      score += 18;
    } else {
      score -= 40;
    }
  } else if (prefs.format === 'movie') {
    score += isMovie ? 14 : -40;
  } else if (prefs.format === 'tv') {
    score += !isMovie ? 14 : -40;
  } else {
    score += 10;
  }

  // 2. Mood & User-Selected Genre overlap (0-38)
  let targetGenreHits = 0;

  if (prefs.genres.length > 0) {
    let matchedUserGenres = 0;
    for (const key of prefs.genres) {
      const def = GENRE_MAP_BY_KEY[key];
      if (!def) continue;
      const hit =
        (def.movieId !== null && ids.includes(def.movieId)) ||
        (def.tvId !== null && ids.includes(def.tvId));
      if (hit) matchedUserGenres++;
    }
    targetGenreHits += matchedUserGenres;
    const ratio = matchedUserGenres / prefs.genres.length;
    score += ratio * 24;
    if (matchedUserGenres === prefs.genres.length) {
      reasons.push(
        prefs.genres.length === 1
          ? `Matches ${GENRE_MAP_BY_KEY[prefs.genres[0]]?.label || prefs.genres[0]}`
          : `Hits all ${matchedUserGenres} selected genres`
      );
    } else if (matchedUserGenres > 0) {
      reasons.push(`Matches ${matchedUserGenres} of ${prefs.genres.length} genres`);
    }
  }

  if (prefs.mood !== 'any') {
    const targetIds = isMovie ? moodDef.movieGenres : moodDef.tvGenres;
    const moodHits = targetIds.filter((gid) => ids.includes(gid)).length;
    targetGenreHits += moodHits;
    score += Math.min(18, moodHits * 8);

    // Subtle text/keyword resonance from overview & title
    const textBlob = `${item.title} ${item.overview}`.toLowerCase();
    const keywordMatches = moodDef.boostKeywords.filter((kw) => textBlob.includes(kw)).length;
    score += Math.min(6, keywordMatches * 2.5);

    if (moodHits > 0 || keywordMatches > 0) {
      reasons.push(`${moodDef.label} vibe`);
    }
  }

  // 3. Rating confidence & Discovery style (0-28)
  const votes = item.voteCount || 350;
  const rating = item.voteAverage || 0;
  const bayes = bayesianRating(rating, votes);

  if (prefs.style === 'hidden_gem') {
    // Reward high ratings that aren't hyper-mainstream blockbusters
    const gemSweetSpot = votes >= 60 && votes <= 2200 ? 10 : votes < 60 ? 2 : 3;
    score += Math.max(0, (rating - 6.2) * 6.5) + gemSweetSpot;
    if (rating >= 7.3 && votes <= 2500) {
      reasons.push('Hidden gem');
    }
  } else if (prefs.style === 'crowd_pleaser') {
    const popBonus = Math.min(10, Math.log10(Math.max(10, votes)) * 2.4);
    score += Math.max(0, (bayes - 5.8) * 6) + popBonus;
    if (votes >= 1500 && rating >= 7.2) {
      reasons.push('Crowd favorite');
    }
  } else if (prefs.style === 'critically_acclaimed') {
    score += Math.max(0, (bayes - 6.0) * 8.5);
    if (rating >= 7.8) {
      reasons.push(`${rating.toFixed(1)}★ Critically acclaimed`);
    }
  } else {
    // Balanced
    score += Math.max(0, (bayes - 5.8) * 6.2) + Math.min(6, Math.log10(Math.max(10, votes)) * 1.4);
    if (rating >= 7.8) {
      reasons.push(`${rating.toFixed(1)}★ Top rated`);
    }
  }

  // 4. Personal Watchlist / History Taste Alignment (0-14)
  if (taste.hasHistory) {
    let affinity = 0;
    for (const gid of ids) {
      affinity += taste.genreWeights.get(gid) || 0;
    }
    const langBonus = lang ? Math.min(3, taste.languageWeights.get(lang) || 0) : 0;
    const totalTaste = Math.min(14, affinity * 1.1 + langBonus);
    score += totalTaste;
    if (totalTaste >= 6) {
      reasons.push('Fits your personal taste');
    }
  }

  // 5. Era fit bonus (0-8)
  const year = item.releaseDate ? parseInt(item.releaseDate.slice(0, 4), 10) : 0;
  if (prefs.era === 'fresh' && year >= 2024) {
    score += 8;
    reasons.push(`Fresh ${year} release`);
  } else if (prefs.era === 'recent' && year >= 2018) {
    score += 6;
  } else if (prefs.era === 'modern' && year >= 2010 && year <= 2019) {
    score += 6;
  } else if (prefs.era === 'classic' && year > 0 && year < 2010) {
    score += 7;
    reasons.push(`${year} Classic`);
  }

  return { score, reasons, targetGenreHits };
}

/**
 * Generates ranked, non-unreleased recommendations with real runtime/season verification
 * on top candidates. Fully deterministic (zero LLM/AI dependencies) and fast.
 */
export async function generateRecommendations(
  prefs: RecommenderPreferences,
  options: {
    watchHistory?: WatchProgress[];
    watchlist?: MediaItem[];
    excludeIds?: number[];
    limit?: number;
  } = {}
): Promise<ScoredRecommendation[]> {
  const { watchHistory = [], watchlist = [], excludeIds = [], limit = 6 } = options;
  const today = getTodayIsoDate();
  const moodDef = MOOD_MAP[prefs.mood];

  const watchedIdSet = new Set<number>(
    prefs.excludeWatched ? watchHistory.map((w) => w.mediaId) : []
  );
  const excludedSet = new Set<number>([...watchedIdSet, ...excludeIds]);

  const queryMovie =
    prefs.format === 'any' ||
    prefs.format === 'movie' ||
    (prefs.commitment === 'quick' || prefs.commitment === 'standard');

  const allowMovies =
    (prefs.format === 'any' || prefs.format === 'movie') &&
    prefs.commitment !== 'miniseries' &&
    prefs.commitment !== 'binge';

  const allowTv =
    (prefs.format === 'any' ||
      prefs.format === 'tv' ||
      prefs.format === 'anime' ||
      prefs.format === 'kdrama') &&
    prefs.commitment !== 'standard';

  // Ensure at least one media type runs if user combines e.g. Movie + Binge
  const effectiveMovie = allowMovies || (!allowTv && queryMovie);
  const effectiveTv = allowTv;

  const movieGenreSet = new Set<number>();
  const tvGenreSet = new Set<number>();

  if (prefs.format === 'anime') {
    tvGenreSet.add(16);
  }

  for (const key of prefs.genres) {
    const def = GENRE_MAP_BY_KEY[key];
    if (!def) continue;
    if (def.movieId !== null) movieGenreSet.add(def.movieId);
    if (def.tvId !== null) tvGenreSet.add(def.tvId);
  }

  // Merge mood genres using OR so queries return rich candidate pools
  const moodMovieIds = moodDef.movieGenres;
  const moodTvIds = moodDef.tvGenres;

  const eraRange = getEraRange(prefs.era, today);

  const buildQueryParams = (
    kind: 'movie' | 'tv',
    page: number,
    useStrictGenres: boolean,
    sortOverride?: string
  ): Record<string, string> => {
    const dateField = kind === 'movie' ? 'primary_release_date' : 'first_air_date';
    const params: Record<string, string> = {
      page: String(page),
      [`${dateField}.lte`]: eraRange.lte,
    };
    if (eraRange.gte) {
      params[`${dateField}.gte`] = eraRange.gte;
    }

    if (sortOverride) {
      params.sort_by = sortOverride;
    } else if (prefs.style === 'critically_acclaimed') {
      params.sort_by = 'vote_average.desc';
      params['vote_count.gte'] = kind === 'movie' ? '450' : '200';
      params['vote_average.gte'] = '7.3';
    } else if (prefs.style === 'hidden_gem') {
      params.sort_by = 'vote_average.desc';
      params['vote_count.gte'] = '70';
      params['vote_count.lte'] = '2500';
      params['vote_average.gte'] = '7.1';
    } else {
      params.sort_by = 'popularity.desc';
      params['vote_count.gte'] = kind === 'movie' ? '150' : '80';
      params['vote_average.gte'] = '6.4';
    }

    if (kind === 'tv') {
      if (prefs.format === 'anime') {
        params.with_original_language = 'ja';
      } else if (prefs.format === 'kdrama') {
        params.with_original_language = 'ko';
      }
    }

    if (kind === 'movie') {
      if (prefs.commitment === 'quick') {
        params['with_runtime.lte'] = '105';
        params['with_runtime.gte'] = '65';
      } else if (prefs.commitment === 'standard') {
        params['with_runtime.gte'] = '100';
        params['with_runtime.lte'] = '165';
      }
    }

    const explicitIds = Array.from(kind === 'movie' ? movieGenreSet : tvGenreSet);
    const moodIds = kind === 'movie' ? moodMovieIds : moodTvIds;

    if (useStrictGenres) {
      if (explicitIds.length > 0 && moodIds.length > 0) {
        // Explicit genres AND best primary mood genre
        const combined = Array.from(new Set([...explicitIds, moodIds[0]]));
        params.with_genres = combined.join(',');
      } else if (explicitIds.length > 0) {
        params.with_genres = explicitIds.join(',');
      } else if (moodIds.length > 0) {
        // OR across mood genres for broad quality pool
        params.with_genres = moodIds.join('|');
      }
    } else if (explicitIds.length > 0 || moodIds.length > 0) {
      // Widened fallback using OR
      const union = Array.from(new Set([...explicitIds, ...moodIds]));
      if (union.length > 0) params.with_genres = union.join('|');
    }

    return params;
  };

  // Harvest diverse pages in parallel for speed & variety
  const tasks: Promise<MediaItem[]>[] = [];

  if (effectiveMovie) {
    tasks.push(
      tmdb.fetchDiscoverCandidates('movie', buildQueryParams('movie', 1, true)),
      tmdb.fetchDiscoverCandidates(
        'movie',
        buildQueryParams('movie', 2, true, prefs.style === 'balanced' ? 'vote_average.desc' : undefined)
      )
    );
  }

  if (effectiveTv) {
    tasks.push(
      tmdb.fetchDiscoverCandidates('tv', buildQueryParams('tv', 1, true)),
      tmdb.fetchDiscoverCandidates(
        'tv',
        buildQueryParams('tv', 2, true, prefs.style === 'balanced' ? 'vote_average.desc' : undefined)
      )
    );
  }

  const initialBatches = await Promise.all(tasks);
  let pool = Array.from(
    new Map(initialBatches.flat().map((m) => [`${m.mediaType}-${m.id}`, m])).values()
  ).filter((item) => !isComingSoon(item) && !excludedSet.has(item.id));

  // Automatic fallback pass if strict intersection yielded too few candidates
  if (pool.length < 8) {
    const fallbackTasks: Promise<MediaItem[]>[] = [];
    if (effectiveMovie) {
      fallbackTasks.push(tmdb.fetchDiscoverCandidates('movie', buildQueryParams('movie', 1, false)));
    }
    if (effectiveTv) {
      fallbackTasks.push(tmdb.fetchDiscoverCandidates('tv', buildQueryParams('tv', 1, false)));
    }
    const fallbackBatches = await Promise.all(fallbackTasks);
    const merged = [...pool, ...fallbackBatches.flat()];
    pool = Array.from(
      new Map(merged.map((m) => [`${m.mediaType}-${m.id}`, m])).values()
    ).filter((item) => !isComingSoon(item) && !excludedSet.has(item.id));
  }

  const taste = buildTasteProfile(watchHistory, watchlist, [...pool, ...watchlist]);

  // First-pass score across all harvested candidates
  const preliminary = pool
    .map((item) => ({
      item,
      ...scoreCandidate(item, prefs, taste),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(limit + 3, 9));

  // Deep-check top candidates via cached TMDB details to verify runtime, season count & digital status
  const verified = await Promise.all(
    preliminary.map(async (entry) => {
      const detailed = await tmdb.getTitleDetails(entry.item.mediaType, entry.item.id);
      const item = detailed || entry.item;

      // Double-check streamable status after release_dates enrichment
      if (isComingSoon(item)) return null;

      let finalScore = entry.score;
      const reasons = [...entry.reasons];

      if (item.mediaType === 'movie' && item.runtime) {
        if (prefs.commitment === 'quick' && item.runtime <= 105) {
          finalScore += 10;
          reasons.push(`Quick ${item.runtime}m watch`);
        } else if (prefs.commitment === 'quick' && item.runtime > 130) {
          finalScore -= 14;
        } else if (prefs.commitment === 'standard' && item.runtime >= 95 && item.runtime <= 155) {
          finalScore += 6;
        }
      } else if (item.mediaType !== 'movie') {
        const seasons = item.numberOfSeasons || 1;
        if (prefs.commitment === 'miniseries' && seasons <= 2) {
          finalScore += 12;
          reasons.push(seasons === 1 ? 'Tight 1-season watch' : 'Short 2-season series');
        } else if (prefs.commitment === 'miniseries' && seasons > 3) {
          finalScore -= 12;
        } else if (prefs.commitment === 'binge' && seasons >= 2) {
          finalScore += 12;
          reasons.push(`${seasons} seasons to binge`);
        } else if (prefs.commitment === 'quick' && seasons === 1) {
          finalScore += 4;
        }
      }

      if (reasons.length === 0 && item.genres?.length) {
        reasons.push(item.genres.slice(0, 2).join(' • '));
      }

      // Normalize score into an intuitive 76%–99% match scale
      const rawClamped = Math.max(25, Math.min(92, finalScore));
      const matchPercent = Math.round(74 + ((rawClamped - 25) / (92 - 25)) * 25);

      return {
        item,
        score: finalScore,
        matchPercent: Math.min(99, Math.max(75, matchPercent)),
        reasons: Array.from(new Set(reasons)).slice(0, 4),
      };
    })
  );

  return verified
    .filter((v): v is ScoredRecommendation => v !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
