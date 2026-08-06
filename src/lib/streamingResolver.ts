import { providers as staticEmergencyProviders, SearchContext } from "./providers";
import { fetchConsumetStream } from "./consumet";
import { getStrategyPriority, StrategyConfig } from "./strategyRegistry";
import { resolveMetadata } from "./metadataResolver";
import { EpisodeMapping, getAlternativeMapping } from "./alternativeMapping";
import { logger } from "./logger";
import { classifyContent } from "./contentClassifier";
import { getDynamicProviders, DynamicProvider } from "./providerRegistry";

export interface ExtendedSearchStrategy {
  strategy: string;
  url: string;
  mappingType: string;
  seasonUsed: number;
  episodeUsed: number;
}

export interface ResolvedStream {
  providerId: string;
  providerName: string;
  priority: number;
  isDirect: boolean;
  timeout?: number;
  retryLimit?: number;
  strategies?: ExtendedSearchStrategy[];
  subtitles?: any[];
  dynamicScore?: number; 
}

export async function resolveStreamingSources(
  tmdbId: string, 
  type: "movie" | "tv" | "anime", 
  season?: number, 
  episode?: number,
  preferredProviderId?: string
): Promise<{ providers: ResolvedStream[], initialPlayback?: ResolvedStream | null }> {
  
  // 1. Fetch Metadata
  const resolvedMeta = await resolveMetadata(tmdbId, type === "anime" ? "tv" : type);
  
  // 2. Classify Content
  const contentClass = classifyContent(resolvedMeta, type === "anime" ? "tv" : type);
  const originCountry = resolvedMeta?.tmdb?.origin_country?.[0] || "";
  const originLang = resolvedMeta?.tmdb?.original_language || "";

  // 3. Build Search Context
  const searchCtx: SearchContext = {
      tmdbId,
      imdbId: resolvedMeta?.tmdb?.external_ids?.imdb_id || null,
      tvdbId: resolvedMeta?.tmdb?.external_ids?.tvdb_id || null,
      title: resolvedMeta?.tmdb?.name || resolvedMeta?.tmdb?.title || null,
      originalTitle: resolvedMeta?.tmdb?.original_name || resolvedMeta?.tmdb?.original_title || null,
      year: resolvedMeta?.tmdb?.first_air_date?.substring(0,4) || resolvedMeta?.tmdb?.release_date?.substring(0,4) || null,
      season: season || 1,
      episode: episode || 1,
      type: contentClass
  };

  // 4. Get Alternative Mappings
  const mappings = await getAlternativeMapping(searchCtx);
  if (mappings.length === 0) {
      mappings.push({ type: "standard", season: season || 1, episode: episode || 1 });
  }

  // 5. Fetch AI Provider Registry
  const dynamicMeta = await getDynamicProviders();

  // 6. Merge Dynamic Metadata with Static Pluggable Logic
  const activeProviders = staticEmergencyProviders.map(sp => {
     if (dynamicMeta) {
        const meta = dynamicMeta.find(m => m.id === sp.id); // Fixed: m.id
        if (meta) {
           return {
               ...sp,
               enabled: meta.enabled,
               priority: meta.basePriority,
               dynamicData: meta 
           };
        }
     }
     // Emergency Fallback Scoring
     return { ...sp, dynamicData: { healthScore: 50, adsLevel: "medium", latencyMs: 500, regionWeights: {}, languageWeights: {} } as DynamicProvider };
  }).filter(p => {
      if (!p.enabled) return false;
      if (type === "anime" && !p.supportsAnime) return false;
      if (type === "tv" && !p.supportsTV) return false;
      if (type === "movie" && !p.supportsMovies) return false;
      return true;
  });

  const embedProviders: ResolvedStream[] = [];

  // 7. Generate & Validate BEFORE Ranking
  activeProviders.forEach(p => {
    const extendedStrategies: ExtendedSearchStrategy[] = [];
    
    mappings.forEach(mapping => {
        const generated = p.generateStrategies(searchCtx, mapping);
        if (generated.length > 0) {
            extendedStrategies.push(...generated.map(s => ({
                strategy: s.strategy,
                url: s.url,
                mappingType: mapping.type,
                seasonUsed: mapping.season,
                episodeUsed: mapping.episode
            })));
        }
    });

    if (extendedStrategies.length > 0) {
        extendedStrategies.sort((a, b) => getStrategyPriority(b.strategy) - getStrategyPriority(a.strategy));
        
        // Calculate AI Score
        let score = (100 - (p.priority * 10));
        const dd = p.dynamicData;
        
        score += (dd.healthScore || 50); 
        
        // Regional AI Weight (Fixed: regionWeights)
        if (originCountry && dd.regionWeights?.[originCountry]) score += dd.regionWeights[originCountry];
        if (originLang && dd.languageWeights?.[originLang]) score += dd.languageWeights[originLang];
        
        if (contentClass === "turkish" && dd.regionWeights?.["TR"]) score += dd.regionWeights["TR"];
        if (contentClass === "anime" && dd.regionWeights?.["JP"]) score += dd.regionWeights["JP"];
        if (contentClass === "kdrama" && dd.regionWeights?.["KR"]) score += dd.regionWeights["KR"];
        
        if (dd.adsLevel === "high") score -= 30;
        else if (dd.adsLevel === "none") score += 20;
        
        const latency = dd.latencyMs || 500;
        if (latency < 300) score += 15;
        if (latency > 800) score -= 20;
        
        if (preferredProviderId && p.id === preferredProviderId) {
            score += 1000;
        }

        embedProviders.push({
            providerId: p.id,
            providerName: p.name,
            priority: p.priority,
            timeout: p.timeout,
            retryLimit: p.retryLimit,
            isDirect: false,
            strategies: extendedStrategies,
            dynamicScore: score
        });
    }
  });

  // 8. Rank by AI Score
  embedProviders.sort((a, b) => (b.dynamicScore || 0) - (a.dynamicScore || 0));

  let initialPlayback: ResolvedStream | null = null;
  
  if (type === "anime") {
     const consumetData = await fetchConsumetStream(tmdbId, type === "anime" ? "tv" : type, season || 1, episode || 1);
     if (consumetData && consumetData.sources && consumetData.sources.length > 0) {
         initialPlayback = {
             providerId: "internal_direct",
             providerName: "Consumet (Auto)",
             priority: 0,
             isDirect: true,
             strategies: [{ strategy: "Consumet_HLS", url: consumetData.sources[0].url, mappingType: "standard", seasonUsed: season || 1, episodeUsed: episode || 1 }],
             subtitles: consumetData.subtitles || []
         };
     }
  }

  return { providers: embedProviders, initialPlayback };
}
