import { ContentType } from "./contentClassifier";
import { EpisodeMapping } from "./alternativeMapping";

export interface SearchContext {
  tmdbId: string;
  imdbId: string | null;
  tvdbId: string | null;
  title: string | null;
  originalTitle: string | null;
  year: string | null;
  season?: number;
  episode?: number;
  type: ContentType;
}

export interface SearchStrategy {
  strategy: string;
  url: string;
}

export interface ProviderConfig {
  id: string;
  name: string;
  enabled: boolean;
  priority: number;
  timeout: number;
  retryLimit: number;
  
  supportsMovies: boolean;
  supportsTV: boolean;
  supportsAnime: boolean;
  animeDisableReason?: string;
  supportsTurkish: boolean;
  turkishDisableReason?: string;
  supportsKDrama: boolean;
  kdramaDisableReason?: string;

  generateStrategies: (ctx: SearchContext, mapping: EpisodeMapping) => SearchStrategy[];
}

export const providers: ProviderConfig[] = [
  {
    id: "vidme",
    name: "Server 1 (VidSrc ME)",
    enabled: true,
    priority: 1,
    timeout: 8000,
    retryLimit: 1,
    supportsMovies: true,
    supportsTV: true,
    supportsAnime: true,
    supportsTurkish: true,
    supportsKDrama: true,
    generateStrategies: (ctx, mapping) => {
      const s = [];
      if (ctx.type === "movie" || ctx.type === "unknown") {
        s.push({ strategy: "TMDB", url: `https://vidsrc.me/embed/movie?tmdb=${ctx.tmdbId}` });
        if (ctx.imdbId) s.push({ strategy: "IMDb", url: `https://vidsrc.me/embed/movie?imdb=${ctx.imdbId}` });
      } else {
        s.push({ strategy: "TMDB", url: `https://vidsrc.me/embed/tv?tmdb=${ctx.tmdbId}&season=${mapping.season}&episode=${mapping.episode}` });
        if (ctx.imdbId) s.push({ strategy: "IMDb", url: `https://vidsrc.me/embed/tv?imdb=${ctx.imdbId}&season=${mapping.season}&episode=${mapping.episode}` });
      }
      return s;
    }
  },
  {
    id: "multi",
    name: "Server 2 (MultiEmbed)",
    enabled: true,
    priority: 2,
    timeout: 8000,
    retryLimit: 1,
    supportsMovies: true,
    supportsTV: true,
    supportsAnime: false,
    animeDisableReason: "UNVERIFIED: Temporarily Disabled. Reason: Community reports indicate frequent mapping errors for Japanese anime. Needs production verification.",
    supportsTurkish: true,
    supportsKDrama: true,
    generateStrategies: (ctx, mapping) => {
      const s = [];
      if (ctx.type === "movie" || ctx.type === "unknown") {
        s.push({ strategy: "TMDB", url: `https://multiembed.mov/?video_id=${ctx.tmdbId}&tmdb=1` });
        if (ctx.imdbId) s.push({ strategy: "IMDb", url: `https://multiembed.mov/?video_id=${ctx.imdbId}&tmdb=0` });
      } else {
        s.push({ strategy: "TMDB", url: `https://multiembed.mov/?video_id=${ctx.tmdbId}&tmdb=1&s=${mapping.season}&e=${mapping.episode}` });
        if (ctx.imdbId) s.push({ strategy: "IMDb", url: `https://multiembed.mov/?video_id=${ctx.imdbId}&tmdb=0&s=${mapping.season}&e=${mapping.episode}` });
      }
      return s;
    }
  },
  {
    id: "smash",
    name: "Server 3 (SmashyStream)",
    enabled: true,
    priority: 3,
    timeout: 10000, 
    retryLimit: 1,
    supportsMovies: true,
    supportsTV: true,
    supportsAnime: true,
    supportsTurkish: false,
    turkishDisableReason: "UNVERIFIED: Temporarily Disabled. Reason: API frequently uses incorrect absolute episodes for Turkish series. Needs production verification.",
    supportsKDrama: true,
    generateStrategies: (ctx, mapping) => {
      const s = [];
      if (ctx.type === "movie" || ctx.type === "unknown") {
        s.push({ strategy: "TMDB", url: `https://embed.smashystream.com/playere.php?tmdb=${ctx.tmdbId}` });
        if (ctx.imdbId) s.push({ strategy: "IMDb", url: `https://embed.smashystream.com/playere.php?imdb=${ctx.imdbId}` });
      } else {
        s.push({ strategy: "TMDB", url: `https://embed.smashystream.com/playere.php?tmdb=${ctx.tmdbId}&season=${mapping.season}&episode=${mapping.episode}` });
        if (ctx.imdbId) s.push({ strategy: "IMDb", url: `https://embed.smashystream.com/playere.php?imdb=${ctx.imdbId}&season=${mapping.season}&episode=${mapping.episode}` });
      }
      return s;
    }
  },
  {
    id: "vidsrcto",
    name: "Server 4 (VidSrc.to)",
    enabled: true,
    priority: 4,
    timeout: 8000,
    retryLimit: 1,
    supportsMovies: true,
    supportsTV: true,
    supportsAnime: true,
    supportsTurkish: true,
    supportsKDrama: true,
    generateStrategies: (ctx, mapping) => {
      const s = [];
      if (ctx.type === "movie" || ctx.type === "unknown") {
        s.push({ strategy: "TMDB", url: `https://vidsrc.to/embed/movie/${ctx.tmdbId}` });
        if (ctx.imdbId) s.push({ strategy: "IMDb", url: `https://vidsrc.to/embed/movie/${ctx.imdbId}` });
      } else {
        s.push({ strategy: "TMDB", url: `https://vidsrc.to/embed/tv/${ctx.tmdbId}/${mapping.season}/${mapping.episode}` });
        if (ctx.imdbId) s.push({ strategy: "IMDb", url: `https://vidsrc.to/embed/tv/${ctx.imdbId}/${mapping.season}/${mapping.episode}` });
      }
      return s;
    }
  },
  {
    id: "2embed",
    name: "Server 5 (2Embed)",
    enabled: true,
    priority: 5,
    timeout: 8000,
    retryLimit: 1,
    supportsMovies: true,
    supportsTV: true,
    supportsAnime: false,
    animeDisableReason: "UNVERIFIED: Temporarily Disabled. Reason: Does not reliably index eastern animation DBs. Needs production verification.",
    supportsTurkish: true,
    supportsKDrama: false,
    kdramaDisableReason: "UNVERIFIED: Temporarily Disabled. Reason: High failure rate for Korean Drama offsets. Needs production verification.",
    generateStrategies: (ctx, mapping) => {
      const s = [];
      if (ctx.type === "movie" || ctx.type === "unknown") {
        s.push({ strategy: "TMDB", url: `https://www.2embed.cc/embed/${ctx.tmdbId}` });
      } else {
        s.push({ strategy: "TMDB", url: `https://www.2embed.cc/embedtv/${ctx.tmdbId}&s=${mapping.season}&e=${mapping.episode}` });
      }
      return s;
    }
  }
];
