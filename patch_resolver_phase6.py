import re

file_path = r"c:\hager.move\src\lib\streamingResolver.ts"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Imports
imports = """import { resolveMetadata, ResolvedMetadata } from './metadataResolver';
import { providers, SearchContext } from './providers';
import { fetchConsumetStream, ConsumetSource, ConsumetSubtitle } from './consumet';
import { logger } from './logger';
import { classifyContent, ContentType } from './contentClassifier';
import { getAlternativeMapping } from './alternativeMapping';"""
content = re.sub(r"import \{ resolveMetadata, ResolvedMetadata \} from './metadataResolver';\nimport \{ providers \} from './providers';\nimport \{ fetchConsumetStream, ConsumetSource, ConsumetSubtitle \} from './consumet';\nimport \{ logger \} from './logger';", imports, content)

# 2. Add strategy to ResolvedStream
old_resolved = """  providerName: string;
  url: string | null;"""

new_resolved = """  providerName: string;
  strategy?: string;
  url: string | null;"""
content = content.replace(old_resolved, new_resolved)

# 3. Update ResolvedStreamingData type
old_data_type = """  episode?: number;
  type: "movie" | "tv" | "anime";"""
new_data_type = """  episode?: number;
  type: ContentType;"""
content = content.replace(old_data_type, new_data_type)

# 4. Content classifier and context
old_resolver_start = """  const metaType = type === "movie" ? "movie" : "tv";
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
  }"""

new_resolver_start = """  const metaType = type === "movie" ? "movie" : "tv";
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

  // Phase 6: Content Classification
  const contentType = classifyContent(metadata, metaType);
  logger.info("StreamingResolver", `Detected Content Type: ${contentType} for TMDB ID: ${tmdbId}`);

  const searchCtx: SearchContext = {
    tmdbId,
    imdbId,
    tvdbId,
    title: englishTitle,
    originalTitle,
    year: releaseYear,
    season,
    episode,
    type: contentType
  };

  // Phase 6: Alternative Episode Mapping
  const mappings = await getAlternativeMapping(searchCtx);
  logger.info("StreamingResolver", `Alternative mappings generated: ${mappings.length}`);"""
content = content.replace(old_resolver_start, new_resolver_start)

# 5. Build embed providers with generateUrls
old_embeds = """  const embedProviders: ResolvedStream[] = [];
  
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
      timeout: p.timeout,
      retryLimit: p.retryLimit,
      state: url ? "READY" : "OFFLINE"
    });
  }"""

new_embeds = """  const embedProviders: ResolvedStream[] = [];
  
  const sortedProviders = providers
    .filter(p => p.enabled)
    .filter(p => {
      // Phase 6: Provider Filtering
      if (contentType === "movie" && !p.supportsMovies) return false;
      if (contentType === "tv" && !p.supportsTV) return false;
      if (contentType === "anime" && !p.supportsAnime) return false;
      if (contentType === "turkish" && !p.supportsTurkish) return false;
      if (contentType === "kdrama" && !p.supportsKDrama) return false;
      return true;
    })
    .sort((a, b) => a.priority - b.priority);

  // Map user-visible providers using multiple strategies and mappings
  for (const p of sortedProviders) {
    // Generate URLs for all mappings
    for (const mapping of mappings) {
      const generated = p.generateUrls(searchCtx, mapping);
      for (const gen of generated) {
        embedProviders.push({
          providerId: `${p.id}-${gen.strategy}-${mapping.season}-${mapping.episode}`,
          providerName: `${p.name} (${gen.strategy})`,
          strategy: gen.strategy,
          url: gen.url,
          priority: p.priority,
          timeout: p.timeout,
          retryLimit: p.retryLimit,
          state: gen.url ? "READY" : "OFFLINE"
        });
      }
    }
  }"""
content = content.replace(old_embeds, new_embeds)

# 6. Change return type to contentType
old_return = """    episode,
    type,
    providers: embedProviders,"""

new_return = """    episode,
    type: contentType,
    providers: embedProviders,"""
content = content.replace(old_return, new_return)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated streamingResolver.ts for Phase 6 Content Pipelines")
