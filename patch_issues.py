import os
import re

# 1. Update omdb.ts
omdb_path = r"c:\hager.move\src\lib\omdb.ts"
with open(omdb_path, "r", encoding="utf-8") as f:
    omdb_content = f.read()
if "import { logger }" not in omdb_content:
    omdb_content = "import { logger } from './logger';\n" + omdb_content
omdb_content = omdb_content.replace('console.warn("OMDB_API_KEY is missing', 'logger.warn("OMDb", "OMDB_API_KEY is missing')
omdb_content = omdb_content.replace('console.warn(`OMDb API returned status', 'logger.warn("OMDb", `OMDb API returned status')
omdb_content = omdb_content.replace('console.error("fetchOMDbData error:", error);', 'logger.warn("OMDb", "fetchOMDbData error:", error.message || error);')
with open(omdb_path, "w", encoding="utf-8") as f:
    f.write(omdb_content)

# 2. Update tvmaze.ts
tvmaze_path = r"c:\hager.move\src\lib\tvmaze.ts"
with open(tvmaze_path, "r", encoding="utf-8") as f:
    tvmaze_content = f.read()
if "import { logger }" not in tvmaze_content:
    tvmaze_content = "import { logger } from './logger';\n" + tvmaze_content
tvmaze_content = tvmaze_content.replace('console.warn(`TVMaze API returned status', 'logger.warn("TVMaze", `TVMaze API returned status')
tvmaze_content = tvmaze_content.replace('console.error("fetchTVMazeByIMDb error:", error);', 'logger.warn("TVMaze", "fetchTVMazeByIMDb error:", error.message || error);')
tvmaze_content = tvmaze_content.replace('console.error("fetchTVMazeByTVDB error:", error);', 'logger.warn("TVMaze", "fetchTVMazeByTVDB error:", error.message || error);')
tvmaze_content = tvmaze_content.replace('console.error("fetchTVMazeShowWithEpisodes error:", error);', 'logger.warn("TVMaze", "fetchTVMazeShowWithEpisodes error:", error.message || error);')
with open(tvmaze_path, "w", encoding="utf-8") as f:
    f.write(tvmaze_content)

# 3. Update tmdb.ts
tmdb_path = r"c:\hager.move\src\lib\tmdb.ts"
with open(tmdb_path, "r", encoding="utf-8") as f:
    tmdb_content = f.read()
if "import { logger }" not in tmdb_content:
    tmdb_content = "import { logger } from './logger';\n" + tmdb_content
tmdb_content = tmdb_content.replace('console.warn(`TMDB API Error ${res.status}: Retrying... (${retries} left)`);', 'logger.warn("TMDB", `TMDB API Error ${res.status}: Retrying... (${retries} left)`);')
tmdb_content = tmdb_content.replace('console.error(`TMDB API Error ${res.status}: ${res.statusText} — ${url}`);', 'logger.warn("TMDB", `TMDB API Error ${res.status}: ${res.statusText} — ${url}`);')
tmdb_content = tmdb_content.replace('console.warn(`TMDB fetch error: Retrying... (${retries} left)`);', 'logger.warn("TMDB", `TMDB fetch error: Retrying... (${retries} left)`);')
tmdb_content = tmdb_content.replace('console.error("TMDB fetch error:", error);', 'logger.warn("TMDB", "fetch error:", error.message || error);')
tmdb_content = tmdb_content.replace('console.error("fetchMovieDetails error:", error);', 'logger.warn("TMDB", "fetchMovieDetails error:", error.message || error);')
tmdb_content = tmdb_content.replace('console.error("fetchMovieCollection error:", error);', 'logger.warn("TMDB", "fetchMovieCollection error:", error.message || error);')
tmdb_content = tmdb_content.replace('console.error("fetchTVSeason error:", error);', 'logger.warn("TMDB", "fetchTVSeason error:", error.message || error);')
with open(tmdb_path, "w", encoding="utf-8") as f:
    f.write(tmdb_content)

# 4. Update ProviderHealthManager.ts for Strategy Cache
health_path = r"c:\hager.move\src\lib\ProviderHealthManager.ts"
with open(health_path, "r", encoding="utf-8") as f:
    health_content = f.read()

old_title_cache = """export interface TitleCache {
  tmdbId: string;
  season?: number;
  episode?: number;
  successfulProviderId: string;
}"""
new_title_cache = """export interface TitleCache {
  tmdbId: string;
  season?: number;
  episode?: number;
  successfulProviderId: string;
  successfulStrategy?: string;
  timestamp?: number;
}"""
health_content = health_content.replace(old_title_cache, new_title_cache)

old_record_success = """  public recordSuccess(providerId: string, loadTimeMs: number, tmdbId: string, season?: number, episode?: number) {
    this.initStats(providerId);
    this.stats[providerId].successCount += 1;
    this.stats[providerId].totalLoadTimeMs += loadTimeMs;
    this.stats[providerId].lastSuccess = Date.now();

    const cacheKey = `${tmdbId}-${season || 1}-${episode || 1}`;
    this.titleCache[cacheKey] = { tmdbId, season, episode, successfulProviderId: providerId };"""
new_record_success = """  public recordSuccess(providerId: string, loadTimeMs: number, tmdbId: string, season?: number, episode?: number, strategy?: string) {
    this.initStats(providerId);
    this.stats[providerId].successCount += 1;
    this.stats[providerId].totalLoadTimeMs += loadTimeMs;
    this.stats[providerId].lastSuccess = Date.now();

    const cacheKey = `${tmdbId}-${season || 1}-${episode || 1}`;
    this.titleCache[cacheKey] = { 
        tmdbId, 
        season, 
        episode, 
        successfulProviderId: providerId,
        successfulStrategy: strategy,
        timestamp: Date.now()
    };"""
health_content = health_content.replace(old_record_success, new_record_success)

old_get_cached = """  public getCachedProvider(tmdbId: string, season?: number, episode?: number): string | null {
    const cacheKey = `${tmdbId}-${season || 1}-${episode || 1}`;
    return this.titleCache[cacheKey]?.successfulProviderId || null;
  }"""
new_get_cached = """  public getCachedProvider(tmdbId: string, season?: number, episode?: number): string | null {
    const cacheKey = `${tmdbId}-${season || 1}-${episode || 1}`;
    return this.titleCache[cacheKey]?.successfulProviderId || null;
  }
  
  public getCachedStrategy(tmdbId: string, season?: number, episode?: number): string | null {
    const cacheKey = `${tmdbId}-${season || 1}-${episode || 1}`;
    return this.titleCache[cacheKey]?.successfulStrategy || null;
  }"""
health_content = health_content.replace(old_get_cached, new_get_cached)

with open(health_path, "w", encoding="utf-8") as f:
    f.write(health_content)

print("Patching scripts 1-4 complete.")
