import { SearchContext } from "./providers";

export interface EpisodeMapping {
  type: string;
  season: number;
  episode: number;
}

/**
 * Abstraction layer for Alternative Episode Mapping.
 * Sequential fallback support for different episode numbering systems.
 */
export async function getAlternativeMapping(ctx: SearchContext): Promise<EpisodeMapping[]> {
  console.log('[DEBUG-RESOLVER] ENTER: getAlternativeMapping inside file');
  const tt0 = Date.now();
  const res = await (async () => {
  const mappings: EpisodeMapping[] = [];
  
  if (!ctx.season || !ctx.episode) return mappings;
  
  // 1. Standard Mapping
  mappings.push({ type: "Standard Mapping", season: ctx.season, episode: ctx.episode });

  // 2. Turkish Alternative (Absolute Episode)
  if (ctx.type === "turkish") {
    if (ctx.season > 1) {
      mappings.push({ type: "Alternative Season Mapping", season: 1, episode: ctx.episode });
      // In the future: TVMaze Episode Mapping can be pushed here
    }
  }

  // 3. Anime Alternative (Absolute Episode)
  if (ctx.type === "anime") {
    if (ctx.season > 1) {
      mappings.push({ type: "Absolute Episode Mapping", season: 1, episode: ctx.episode });
    }
  }
  
  return mappings;
  })();
  console.log('[DEBUG-RESOLVER] EXIT: getAlternativeMapping inside file | Time: ' + (Date.now() - tt0) + 'ms');
  return res;
}
