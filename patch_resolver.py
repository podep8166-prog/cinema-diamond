import re

file_path = r"c:\hager.move\src\lib\streamingResolver.ts"

content = """import { resolveMetadata, ResolvedMetadata } from './metadataResolver';
import { providers } from './providers';
import { fetchConsumetStream, ConsumetSource, ConsumetSubtitle } from './consumet';
import { logger } from './logger';

export type ProviderState = "READY" | "FAILED" | "OFFLINE" | "LOADING" | "DISABLED";

export interface ResolvedStream {
  providerId: string;
  providerName: string;
  url: string | null;
  priority: number;
  state: ProviderState;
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
  providers: ResolvedStream[];
  initialPlayback: ResolvedStream | null;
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

  const embedProviders: ResolvedStream[] = [];
  
  const sortedProviders = providers
    .filter(p => p.enabled)
    .sort((a, b) => a.priority - b.priority);

  // Map user-visible providers
  for (const p of sortedProviders) {
    const url = type === "movie" && p.movieUrl 
      ? p.movieUrl(tmdbId) 
      : (p.tvUrl ? p.tvUrl(tmdbId, season || 1, episode || 1) : null);
      
    embedProviders.push({
      providerId: p.id,
      providerName: p.name,
      url: url || null,
      priority: p.priority,
      state: url ? "READY" : "OFFLINE"
    });
  }

  let initialPlayback: ResolvedStream | null = null;

  // 1. Try internal direct stream layer (Consumet)
  try {
    const consumetData = await fetchConsumetStream(tmdbId, type, season, episode);
    if (consumetData && consumetData.sources.length > 0) {
      const defaultSource = consumetData.sources.find(s => s.quality === "auto" || s.quality === "1080p") || consumetData.sources[0];
      initialPlayback = {
        providerId: "internal_direct",
        providerName: "Internal Direct Stream",
        url: defaultSource.url,
        priority: -1,
        state: "READY",
        isDirect: true,
        directSources: consumetData.sources,
        subtitles: consumetData.subtitles
      };
      logger.info("StreamingResolver", "Resolved internal direct stream as initial playback.");
    }
  } catch (err) {
    logger.warn("StreamingResolver", "Internal direct stream failed or unavailable, falling back to embeds.");
  }

  // 2. If direct stream failed or unavailable, default to first available embed provider
  if (!initialPlayback && embedProviders.length > 0) {
    initialPlayback = embedProviders[0];
    logger.info("StreamingResolver", `Assigned ${initialPlayback.providerName} as initial playback.`);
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
    providers: embedProviders,
    initialPlayback
  };
}
"""

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated streamingResolver.ts for Phase 4 Architecture Patch")
