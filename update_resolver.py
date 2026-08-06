import re

file_path = r"c:\hager.move\src\lib\streamingResolver.ts"

content = """import { resolveMetadata, ResolvedMetadata } from './metadataResolver';
import { providers } from './providers';
import { fetchConsumetStream, ConsumetSource, ConsumetSubtitle } from './consumet';

export interface ResolvedStream {
  providerId: string;
  providerName: string;
  url: string;
  priority: number;
  isDirect?: boolean;
  directSources?: ConsumetSource[];
  subtitles?: ConsumetSubtitle[];
}

export interface ResolvedStreamingData {
  tmdbId: string;
  imdbId: string | null;
  tvdbId: string | null;
  originalTitle: string | null;
  englishTitle: string | null;
  originalLanguage: string | null;
  releaseYear: string | null;
  season?: number;
  episode?: number;
  type: "movie" | "tv" | "anime";
  streams: ResolvedStream[];
}

/**
 * StreamingResolver handles extracting necessary identifiers from the metadata 
 * and maps them to the appropriate streaming providers. 
 * SmartPlayer ONLY consumes the output of this resolver.
 */
export async function resolveStreamingSources(
  tmdbId: string, 
  type: "movie" | "tv" | "anime", 
  season?: number, 
  episode?: number
): Promise<ResolvedStreamingData | null> {
  const metaType = type === "movie" ? "movie" : "tv";
  const metadata = await resolveMetadata(tmdbId, metaType);
  
  if (!metadata || !metadata.tmdb) {
    return null;
  }

  const tmdb = metadata.tmdb;
  const imdbId = tmdb.external_ids?.imdb_id || metadata.omdb?.imdbID || null;
  const tvdbId = tmdb.external_ids?.tvdb_id || metadata.tvmaze?.externals?.thetvdb || null;
  
  const originalTitle = tmdb.original_title || tmdb.original_name || null;
  const englishTitle = tmdb.title || tmdb.name || null;
  const originalLanguage = tmdb.original_language || null;
  
  let releaseYear = null;
  if (metaType === "movie" && tmdb.release_date) {
    releaseYear = tmdb.release_date.split("-")[0];
  } else if (metaType === "tv" && tmdb.first_air_date) {
    releaseYear = tmdb.first_air_date.split("-")[0];
  }

  const streams: ResolvedStream[] = [];
  
  // Phase 4: Iterate over providers.ts as single source of truth
  const sortedProviders = providers
    .filter(p => p.enabled)
    .sort((a, b) => a.priority - b.priority);

  for (const p of sortedProviders) {
    if (p.isDirect) {
      // Direct stream logic (Consumet)
      const consumetData = await fetchConsumetStream(tmdbId, type, season, episode);
      if (consumetData && consumetData.sources.length > 0) {
        const defaultSource = consumetData.sources.find(s => s.quality === "auto" || s.quality === "1080p") || consumetData.sources[0];
        streams.push({
          providerId: p.id,
          providerName: p.name,
          url: defaultSource.url,
          priority: p.priority,
          isDirect: true,
          directSources: consumetData.sources,
          subtitles: consumetData.subtitles
        });
      }
    } else {
      // Embed logic
      const url = type === "movie" && p.movieUrl 
        ? p.movieUrl(tmdbId) 
        : (p.tvUrl ? p.tvUrl(tmdbId, season || 1, episode || 1) : "");
        
      if (url) {
        streams.push({
          providerId: p.id,
          providerName: p.name,
          url,
          priority: p.priority
        });
      }
    }
  }

  return {
    tmdbId,
    imdbId,
    tvdbId,
    originalTitle,
    englishTitle,
    originalLanguage,
    releaseYear,
    season,
    episode,
    type,
    streams
  };
}
"""

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated streamingResolver.ts to use Provider Registry as single source of truth")
