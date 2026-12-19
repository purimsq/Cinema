import { MediaItem, StreamSource, AppSettings } from '../types/cinema';

export interface EmbedServerDef {
  id: string;
  name: string;
  badge: string;
  provider: string;
  buildMovieUrl: (tmdbId: number) => string;
  buildTvUrl: (tmdbId: number, season: number, episode: number) => string;
}

export const EMBED_SERVERS: EmbedServerDef[] = [
  {
    id: 'vidlink',
    name: 'Server 1 (VidLink HD)',
    badge: '4K • Primary',
    provider: 'VidLink',
    buildMovieUrl: (id) => `https://vidlink.pro/movie/${id}?primaryColor=e50914&autoplay=true`,
    buildTvUrl: (id, s, e) => `https://vidlink.pro/tv/${id}/${s}/${e}?primaryColor=e50914&autoplay=true`,
  },
  {
    id: 'vidsrc-to',
    name: 'Server 2 (VidSrc Pro)',
    badge: 'Backup CDN',
    provider: 'VidSrc',
    buildMovieUrl: (id) => `https://vidsrc.to/embed/movie/${id}?autoplay=1`,
    buildTvUrl: (id, s, e) => `https://vidsrc.to/embed/tv/${id}/${s}/${e}?autoplay=1`,
  },
];

export class StreamResolverService {
  /**
   * Resolves playable video streams for any movie or TV episode (VidLink & VidSrc)
   */
  async resolveStreams(
    media: MediaItem,
    _settings?: AppSettings,
    season: number = 1,
    episode: number = 1,
    _startTime?: number
  ): Promise<StreamSource[]> {
    const results: StreamSource[] = [];

    if (media.id) {
      EMBED_SERVERS.forEach((server) => {
        const streamUrl =
          media.mediaType === 'movie'
            ? server.buildMovieUrl(media.id)
            : server.buildTvUrl(media.id, season, episode);

        results.push({
          id: `${server.id}-${media.id}-${season}-${episode}`,
          name: server.name,
          quality: '4K',
          url: streamUrl,
          size: server.badge,
          seeds: 9999,
          provider: server.provider,
          isCached: true,
          isEmbed: true,
        });
      });
    }

    return results;
  }
}

export const streamResolver = new StreamResolverService();
