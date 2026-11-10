import { MediaItem, StreamSource, AppSettings } from '../types/cinema';

export interface EmbedServerDef {
  id: string;
  name: string;
  badge: string;
  provider: string;
  buildMovieUrl: (tmdbId: number, startTime?: number) => string;
  buildTvUrl: (tmdbId: number, season: number, episode: number, startTime?: number) => string;
}

export const EMBED_SERVERS: EmbedServerDef[] = [
  {
    id: 'vidlink',
    name: 'Server 1 (VidLink HD)',
    badge: '4K • Ad-Free',
    provider: 'VidLink',
    buildMovieUrl: (id, startTime) =>
      `https://vidlink.pro/movie/${id}?primaryColor=e50914&autoplay=false${
        startTime && startTime > 15 ? `&startAt=${Math.floor(startTime)}` : ''
      }`,
    buildTvUrl: (id, s, e, startTime) =>
      `https://vidlink.pro/tv/${id}/${s}/${e}?primaryColor=e50914&autoplay=false${
        startTime && startTime > 15 ? `&startAt=${Math.floor(startTime)}` : ''
      }`,
  },
  {
    id: 'vidsrc-to',
    name: 'Server 2 (VidSrc Pro)',
    badge: 'Ultra Fast CDN',
    provider: 'VidSrc',
    buildMovieUrl: (id) => `https://vidsrc.to/embed/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://vidsrc.to/embed/tv/${id}/${s}/${e}`,
  },
  {
    id: 'embedsu',
    name: 'Server 3 (EmbedSu Ultra)',
    badge: 'High Speed 1080p',
    provider: 'EmbedSu',
    buildMovieUrl: (id) => `https://embed.su/embed/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://embed.su/embed/tv/${id}/${s}/${e}`,
  },
  {
    id: 'autoembed',
    name: 'Server 4 (AutoEmbed Multi)',
    badge: 'Multi-Language',
    provider: 'AutoEmbed',
    buildMovieUrl: (id) => `https://player.autoembed.cc/embed/movie/${id}`,
    buildTvUrl: (id, s, e) => `https://player.autoembed.cc/embed/tv/${id}/${s}/${e}`,
  },
  {
    id: '2embed',
    name: 'Server 5 (2Embed Fast)',
    badge: 'Failover VIP',
    provider: '2Embed',
    buildMovieUrl: (id) => `https://www.2embed.cc/embed/${id}`,
    buildTvUrl: (id, s, e) => `https://www.2embed.cc/embedtv/${id}&s=${s}&e=${e}`,
  },
];

export class StreamResolverService {
  /**
   * Resolves playable video streams for any movie or TV episode
   */
  async resolveStreams(
    media: MediaItem,
    settings: AppSettings,
    season: number = 1,
    episode: number = 1,
    startTime?: number
  ): Promise<StreamSource[]> {
    const results: StreamSource[] = [];

    // 1. Build Multi-Server Streaming Embeds for any TMDB item
    if (media.id) {
      EMBED_SERVERS.forEach((server) => {
        const streamUrl =
          media.mediaType === 'movie'
            ? server.buildMovieUrl(media.id, startTime)
            : server.buildTvUrl(media.id, season, episode, startTime);

        results.push({
          id: `${server.id}-${media.id}-${season}-${episode}`,
          name: `${server.name}`,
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

    // 2. If Torbox API key is provided, query Torbox for cached debrid torrents
    if (settings.debridProvider === 'torbox' && settings.debridApiKey) {
      try {
        const torboxStreams = await this.resolveTorboxStreams(media, settings.debridApiKey, season, episode);
        results.push(...torboxStreams);
      } catch (err) {
        console.warn('Torbox stream resolution error:', err);
      }
    }

    // 3. If Real-Debrid API key is provided
    if (settings.debridProvider === 'realdebrid' && settings.debridApiKey) {
      try {
        const rdStreams = await this.resolveRealDebridStreams(media, settings.debridApiKey, season, episode);
        results.push(...rdStreams);
      } catch (err) {
        console.warn('Real-Debrid stream resolution error:', err);
      }
    }

    // 4. If the item has explicit direct stream sources (e.g. from Custom URL player)
    if (media.streamSources && media.streamSources.length > 0) {
      results.push(...media.streamSources);
    }

    // 5. Provide Direct Native HLS Stream option for Full Custom Player UI
    results.push({
      id: `native-hls-${media.id}`,
      name: 'Native Video Engine (Custom Controls)',
      quality: '1080p',
      url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
      size: 'Adaptive HLS',
      seeds: 9999,
      provider: 'Native Engine',
      isCached: true,
      isEmbed: false,
    });

    return results;
  }

  private async resolveTorboxStreams(
    media: MediaItem,
    apiKey: string,
    season?: number,
    episode?: number
  ): Promise<StreamSource[]> {
    const query = season && episode 
      ? `${media.title} S${String(season).padStart(2, '0')}E${String(episode).padStart(2, '0')}`
      : `${media.title} ${media.releaseDate?.slice(0, 4) || ''}`;

    try {
      const res = await fetch(`https://api.torbox.app/v1/api/torrents/search?query=${encodeURIComponent(query)}`, {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      });

      if (!res.ok) return [];
      const data = await res.json();
      if (!data.data || !Array.isArray(data.data)) return [];

      return data.data.slice(0, 5).map((t: any, idx: number) => ({
        id: `torbox-${t.id || idx}`,
        name: t.name || `${media.title} Torrent`,
        quality: t.name?.includes('2160p') || t.name?.includes('4K') ? '4K' : '1080p',
        url: t.download_url || '',
        size: t.size ? `${(t.size / (1024 * 1024 * 1024)).toFixed(1)} GB` : '4.0 GB',
        seeds: t.seeds || 100,
        provider: 'Torbox',
        isCached: true,
        isEmbed: false,
      }));
    } catch {
      return [];
    }
  }

  private async resolveRealDebridStreams(
    media: MediaItem,
    apiKey: string,
    season?: number,
    episode?: number
  ): Promise<StreamSource[]> {
    return [];
  }
}

export const streamResolver = new StreamResolverService();
