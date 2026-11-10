export interface MediaItem {
  id: number;
  tmdbId?: number;
  imdbId?: string;
  title: string;
  originalTitle?: string;
  overview: string;
  posterPath: string;
  backdropPath: string;
  mediaType: 'movie' | 'tv' | 'anime';
  releaseDate: string;
  voteAverage: number;
  voteCount?: number;
  genres: string[];
  runtime?: number;
  numberOfSeasons?: number;
  numberOfEpisodes?: number;
  seasons?: Season[];
  trailerUrl?: string;
  streamSources?: StreamSource[];
  network?: string;
  rank?: number;
  tagline?: string;
  credits?: {
    cast: CastMember[];
    crew?: CrewMember[];
  };
  recommendations?: MediaItem[];
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profilePath: string;
}

export interface CrewMember {
  id: number;
  name: string;
  job: string;
}

export interface Season {
  seasonNumber: number;
  name: string;
  episodeCount: number;
  episodes: Episode[];
}

export interface Episode {
  episodeNumber: number;
  name: string;
  overview: string;
  stillPath: string;
  airDate: string;
  runtime?: number;
  streamSources?: StreamSource[];
}

export interface StreamSource {
  id: string;
  name: string;
  quality: '4K' | '1080p' | '720p' | string;
  url: string;
  size?: string;
  seeds?: number;
  provider: 'Torbox' | 'Real-Debrid' | 'Direct' | 'Demo' | 'VidLink' | 'VidSrc' | 'EmbedSu' | 'AutoEmbed' | '2Embed' | string;
  isCached?: boolean;
  isEmbed?: boolean;
}

export interface WatchProgress {
  mediaId: number;
  mediaType: 'movie' | 'tv' | 'anime';
  title: string;
  posterPath: string;
  backdropPath: string;
  currentTime: number;
  duration: number;
  season?: number;
  episode?: number;
  updatedAt: number;
}

export interface AppSettings {
  tmdbApiKey: string;
  debridProvider: 'torbox' | 'realdebrid' | 'custom';
  debridApiKey: string;
  autoPlayNext: boolean;
  defaultQuality: 'auto' | '1080p' | '4K';
  preferredAudioLanguage: string;
}
