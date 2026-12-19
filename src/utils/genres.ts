import {
  DiscoverContentType,
  DiscoverFilters,
  MediaItem,
} from '../types/cinema';
import { isComingSoon } from './mediaStatus';

export interface GenreOption {
  key: string;
  label: string;
  movieId: number | null;
  tvId: number | null;
}

export const GENRE_OPTIONS: GenreOption[] = [
  { key: 'action', label: 'Action', movieId: 28, tvId: 10759 },
  { key: 'adventure', label: 'Adventure', movieId: 12, tvId: 10759 },
  { key: 'animation', label: 'Animation', movieId: 16, tvId: 16 },
  { key: 'comedy', label: 'Comedy', movieId: 35, tvId: 35 },
  { key: 'crime', label: 'Crime', movieId: 80, tvId: 80 },
  { key: 'drama', label: 'Drama', movieId: 18, tvId: 18 },
  { key: 'fantasy', label: 'Fantasy', movieId: 14, tvId: 10765 },
  { key: 'horror', label: 'Horror', movieId: 27, tvId: null },
  { key: 'mystery', label: 'Mystery', movieId: 9648, tvId: 9648 },
  { key: 'romance', label: 'Romance', movieId: 10749, tvId: null },
  { key: 'sci-fi', label: 'Sci-Fi', movieId: 878, tvId: 10765 },
  { key: 'thriller', label: 'Thriller', movieId: 53, tvId: null },
  { key: 'family', label: 'Family', movieId: 10751, tvId: 10751 },
  { key: 'documentary', label: 'Documentary', movieId: 99, tvId: 99 },
  { key: 'history', label: 'History', movieId: 36, tvId: null },
  { key: 'war', label: 'War', movieId: 10752, tvId: 10768 },
  { key: 'music', label: 'Music', movieId: 10402, tvId: null },
  { key: 'western', label: 'Western', movieId: 37, tvId: 37 },
];

export const GENRE_MAP_BY_KEY: Record<string, GenreOption> = Object.fromEntries(
  GENRE_OPTIONS.map((g) => [g.key, g])
);

export const CONTENT_TYPE_OPTIONS: { value: DiscoverContentType; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'movie', label: 'Movies' },
  { value: 'tv', label: 'TV Series' },
  { value: 'animation', label: 'Animation' },
  { value: 'anime', label: 'Anime' },
  { value: 'kdrama', label: 'K-Drama' },
];

export const YEAR_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Any Year' },
  { value: '2026', label: '2026' },
  { value: '2025', label: '2025' },
  { value: '2024', label: '2024' },
  { value: '2023', label: '2023' },
  { value: '2020s', label: '2020s' },
  { value: '2010s', label: '2010s' },
  { value: 'classic', label: 'Classic (< 2010)' },
];

export const DEFAULT_FILTERS: DiscoverFilters = {
  contentType: 'all',
  genres: [],
  status: 'all',
  sortBy: 'popularity.desc',
  year: '',
  minRating: 0,
};

export function countActiveFilters(filters: DiscoverFilters): number {
  return (
    (filters.contentType !== 'all' ? 1 : 0) +
    filters.genres.length +
    (filters.status !== 'all' ? 1 : 0) +
    (filters.sortBy !== 'popularity.desc' ? 1 : 0) +
    (filters.year !== '' ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0)
  );
}

export function hasActiveFilters(filters: DiscoverFilters): boolean {
  return countActiveFilters(filters) > 0;
}

/**
 * Normalizes a genre tile display name (e.g. "Sci-Fi") to its canonical filter key ("sci-fi").
 */
export function genreNameToKey(name: string): string {
  const lower = name.trim().toLowerCase();
  const match = GENRE_OPTIONS.find(
    (g) => g.key === lower || g.label.toLowerCase() === lower
  );
  return match ? match.key : lower;
}

function itemHasGenreKey(item: MediaItem, key: string): boolean {
  const def = GENRE_MAP_BY_KEY[key];
  const ids = item.genreIds || [];
  if (def) {
    if (def.movieId !== null && ids.includes(def.movieId)) return true;
    if (def.tvId !== null && ids.includes(def.tvId)) return true;
  }
  const needle = def ? def.label.toLowerCase() : key.toLowerCase();
  return (item.genres || []).some((g) => g.toLowerCase().includes(needle));
}

function matchesYear(dateStr: string | undefined, yearFilter: string): boolean {
  if (!yearFilter) return true;
  const year = dateStr ? parseInt(dateStr.slice(0, 4), 10) : NaN;
  if (isNaN(year)) return false;
  if (yearFilter === '2020s') return year >= 2020 && year <= 2029;
  if (yearFilter === '2010s') return year >= 2010 && year <= 2019;
  if (yearFilter === 'classic') return year < 2010;
  return year === Number(yearFilter);
}

/**
 * Client-side filter matcher for TMDB multi-search results (and fallback pools).
 */
export function matchesFilters(item: MediaItem, filters: DiscoverFilters): boolean {
  // 1. Content type
  const lang = (item.originalLanguage || '').toLowerCase();
  const isAnim = itemHasGenreKey(item, 'animation');
  const isMovie = item.mediaType === 'movie';
  const isTvOrAnime = item.mediaType === 'tv' || item.mediaType === 'anime';

  switch (filters.contentType) {
    case 'movie':
      if (!isMovie) return false;
      break;
    case 'tv':
      if (!isTvOrAnime) return false;
      break;
    case 'animation':
      if (!isAnim) return false;
      break;
    case 'anime':
      if (!(item.mediaType === 'anime' || (isAnim && lang === 'ja'))) return false;
      break;
    case 'kdrama':
      if (!(isTvOrAnime && lang === 'ko')) return false;
      break;
    case 'all':
    default:
      break;
  }

  // 2. Genres (AND logic: match all selected genres)
  for (const gKey of filters.genres) {
    if (!itemHasGenreKey(item, gKey)) return false;
  }

  // 3. Release status
  if (filters.status === 'released' && isComingSoon(item)) return false;
  if (filters.status === 'upcoming' && !isComingSoon(item)) return false;

  // 4. Year
  if (filters.year && !matchesYear(item.releaseDate, filters.year)) return false;

  // 5. Minimum rating
  if (filters.minRating > 0 && (item.voteAverage || 0) < filters.minRating) return false;

  return true;
}

/**
 * Sorts results according to DiscoverSortBy.
 */
export function sortMediaItems(items: MediaItem[], sortBy: DiscoverFilters['sortBy']): MediaItem[] {
  const copy = [...items];
  if (sortBy === 'vote_average.desc') {
    copy.sort((a, b) => (b.voteAverage || 0) - (a.voteAverage || 0));
  } else if (sortBy === 'newest') {
    copy.sort((a, b) => {
      const da = a.releaseDate && a.releaseDate !== 'N/A' ? a.releaseDate : '0000-00-00';
      const db = b.releaseDate && b.releaseDate !== 'N/A' ? b.releaseDate : '0000-00-00';
      return db.localeCompare(da);
    });
  }
  return copy;
}

export function serializeFiltersToParams(
  query: string,
  filters: DiscoverFilters
): URLSearchParams {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (filters.contentType !== 'all') params.set('type', filters.contentType);
  if (filters.genres.length > 0) params.set('genres', filters.genres.join(','));
  if (filters.status !== 'all') params.set('status', filters.status);
  if (filters.sortBy !== 'popularity.desc') params.set('sort', filters.sortBy);
  if (filters.year) params.set('year', filters.year);
  if (filters.minRating > 0) params.set('rating', String(filters.minRating));
  return params;
}

export function parseFiltersFromParams(params: URLSearchParams): DiscoverFilters {
  const rawType = params.get('type') as DiscoverContentType | null;
  const validTypes: DiscoverContentType[] = ['all', 'movie', 'tv', 'animation', 'anime', 'kdrama'];
  const contentType: DiscoverContentType =
    rawType && validTypes.includes(rawType) ? rawType : 'all';

  const rawGenres = params.get('genres') || '';
  const genres = rawGenres
    .split(',')
    .map((g) => g.trim().toLowerCase())
    .filter((g) => Boolean(g) && Boolean(GENRE_MAP_BY_KEY[g]));

  const rawStatus = params.get('status') as DiscoverFilters['status'] | null;
  const status: DiscoverFilters['status'] =
    rawStatus === 'released' || rawStatus === 'upcoming' ? rawStatus : 'all';

  const rawSort = params.get('sort') as DiscoverFilters['sortBy'] | null;
  const sortBy: DiscoverFilters['sortBy'] =
    rawSort === 'vote_average.desc' || rawSort === 'newest' ? rawSort : 'popularity.desc';

  const year = params.get('year') || '';
  const minRating = Number(params.get('rating')) || 0;

  return { contentType, genres, status, sortBy, year, minRating };
}

export interface SearchIntentResult {
  hasIntent: boolean;
  isPureIntent: boolean;
  inferredFilters: DiscoverFilters;
  labels: string[];
}

const PHRASE_INTENTS: {
  phrases: string[];
  contentType?: DiscoverContentType;
  genres?: string[];
  status?: DiscoverFilters['status'];
  label: string;
}[] = [
  {
    phrases: ['k-drama', 'k drama', 'kdrama', 'k-dramas', 'kdramas', 'korean drama', 'korean dramas'],
    contentType: 'kdrama',
    label: 'K-Drama',
  },
  {
    phrases: ['sci-fi', 'sci fi', 'scifi', 'science fiction'],
    genres: ['sci-fi'],
    label: 'Sci-Fi',
  },
  {
    phrases: ['rom-com', 'rom com', 'romcom'],
    genres: ['romance', 'comedy'],
    label: 'Rom-Com',
  },
  {
    phrases: ['coming soon', 'upcoming'],
    status: 'upcoming',
    label: 'Coming Soon',
  },
  {
    phrases: ['tv series', 'tv shows', 'tv show', 'series', 'shows'],
    contentType: 'tv',
    label: 'TV Series',
  },
  {
    phrases: ['movies', 'movie', 'films', 'film'],
    contentType: 'movie',
    label: 'Movies',
  },
  {
    phrases: ['animes', 'anime'],
    contentType: 'anime',
    label: 'Anime',
  },
  {
    phrases: ['animation', 'animated', 'cartoon', 'cartoons'],
    contentType: 'animation',
    label: 'Animation',
  },
];

const SINGLE_WORD_GENRE_ALIASES: Record<string, string> = {
  action: 'action',
  adventure: 'adventure',
  comedy: 'comedy',
  comedies: 'comedy',
  funny: 'comedy',
  crime: 'crime',
  drama: 'drama',
  dramas: 'drama',
  fantasy: 'fantasy',
  horror: 'horror',
  scary: 'horror',
  mystery: 'mystery',
  mysteries: 'mystery',
  romance: 'romance',
  romantic: 'romance',
  thriller: 'thriller',
  thrillers: 'thriller',
  suspense: 'thriller',
  family: 'family',
  documentary: 'documentary',
  documentaries: 'documentary',
  history: 'history',
  historical: 'history',
  war: 'war',
  music: 'music',
  musical: 'music',
  western: 'western',
  westerns: 'western',
};

const VALID_YEAR_TOKENS = new Set(['2026', '2025', '2024', '2023', '2020s', '2010s']);

/**
 * Parses natural search queries (e.g. "k-drama", "sci-fi", "action comedy", "2024 anime")
 * into structured DiscoverFilters while preserving whether non-filter words remain.
 */
export function parseSearchIntent(rawQuery: string): SearchIntentResult {
  const normalized = rawQuery
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) {
    return {
      hasIntent: false,
      isPureIntent: false,
      inferredFilters: DEFAULT_FILTERS,
      labels: [],
    };
  }

  let working = ` ${normalized} `;
  let contentType: DiscoverContentType = 'all';
  const genres: string[] = [];
  let status: DiscoverFilters['status'] = 'all';
  let year = '';
  const labels: string[] = [];

  const addGenre = (key: string) => {
    if (!genres.includes(key)) {
      genres.push(key);
      const label = GENRE_MAP_BY_KEY[key]?.label || key;
      if (!labels.includes(label)) labels.push(label);
    }
  };

  // 1. Extract multi-word & special phrases first
  for (const entry of PHRASE_INTENTS) {
    for (const phrase of entry.phrases) {
      const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|\\s)${escaped}(?=\\s|$)`, 'g');
      if (regex.test(working)) {
        working = working.replace(regex, ' ');
        if (entry.contentType && contentType === 'all') {
          contentType = entry.contentType;
        }
        if (entry.status && status === 'all') {
          status = entry.status;
        }
        if (entry.genres) {
          entry.genres.forEach(addGenre);
        } else if (!labels.includes(entry.label)) {
          labels.push(entry.label);
        }
      }
    }
  }

  // 2. Parse remaining single tokens for genres & optional year
  const remainingTokens = working.trim().split(/\s+/).filter(Boolean);
  const leftoverWords: string[] = [];

  for (const token of remainingTokens) {
    const clean = token.replace(/^-+|-+$/g, '');
    if (!clean) continue;

    if (SINGLE_WORD_GENRE_ALIASES[clean]) {
      addGenre(SINGLE_WORD_GENRE_ALIASES[clean]);
    } else if (
      VALID_YEAR_TOKENS.has(clean) &&
      (contentType !== 'all' || genres.length > 0 || status !== 'all')
    ) {
      year = clean;
      if (!labels.includes(clean)) labels.push(clean);
    } else {
      leftoverWords.push(clean);
    }
  }

  const hasIntent = contentType !== 'all' || genres.length > 0 || status !== 'all';
  const isPureIntent = hasIntent && leftoverWords.length === 0;

  return {
    hasIntent,
    isPureIntent,
    inferredFilters: {
      ...DEFAULT_FILTERS,
      contentType,
      genres,
      status,
      year,
    },
    labels,
  };
}

