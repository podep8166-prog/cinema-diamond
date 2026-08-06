import os

def write_file(path, content):
    with open(path, "w", encoding="utf-8") as f:
        f.write(content.strip() + "\n")
    print(f"Wrote {path}")

# 6. streamingResolver.ts
write_file(r"c:\hager.move\src\lib\streamingResolver.ts", """
import { providers as staticEmergencyProviders } from "./providers";
import { fetchConsumetStream } from "./consumet";
import { getStrategyPriority, StrategyConfig } from "./strategyRegistry";
import { resolveMetadata } from "./metadataResolver";
import { EpisodeMapping } from "./alternativeMapping";
import { logger } from "./logger";
import { classifyContent } from "./contentClassifier";
import { getDynamicProviders, DynamicProvider } from "./providerRegistry";

export interface ExtendedSearchStrategy {
  strategy: string;
  url: string;
  mappingType: "standard" | "absolute" | "turkish" | "offset";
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
  dynamicScore?: number; // AI V2 Scoring
}

export async function resolveStreamingSources(
  tmdbId: string, 
  type: "movie" | "tv" | "anime", 
  season?: number, 
  episode?: number,
  preferredProviderId?: string
): Promise<{ providers: ResolvedStream[], initialPlayback?: ResolvedStream | null }> {
  
  // 1. Fetch Metadata & Classify Content
  const searchCtx = await resolveMetadata(tmdbId, type, season, episode);
  const contentClass = classifyContent(searchCtx.metadata, type);
  const originCountry = searchCtx.metadata?.tmdb?.origin_country?.[0] || "";
  const originLang = searchCtx.metadata?.tmdb?.original_language || "";

  // 2. Fetch AI Provider Registry (Rule 2)
  const dynamicMeta = await getDynamicProviders();

  // 3. Merge Dynamic Metadata with Static Pluggable Logic (Rule 8)
  const activeProviders = staticEmergencyProviders.map(sp => {
     if (dynamicMeta) {
        const meta = dynamicMeta.find(m => m.providerId === sp.id);
        if (meta) {
           return {
               ...sp,
               enabled: meta.enabled,
               priority: meta.basePriority,
               dynamicData: meta // attach for scoring
           };
        }
     }
     // Emergency Fallback Scoring
     return { ...sp, dynamicData: { healthScore: 50, adsLevel: "medium", latencyMs: 500, countryWeights: {}, languageWeights: {} } as DynamicProvider };
  }).filter(p => p.enabled && p.supports[type === "anime" ? "anime" : (type === "tv" ? "tv" : "movie")]);

  const embedProviders: ResolvedStream[] = [];

  // 4. Generate & Validate BEFORE Ranking (Rule 5 & Rule 12)
  activeProviders.forEach(p => {
    const extendedStrategies: ExtendedSearchStrategy[] = [];
    const mappings: EpisodeMapping[] = searchCtx.episodeMappings || [{ type: "standard", mappedSeason: searchCtx.season || 1, mappedEpisode: searchCtx.episode || 1 }];
    
    mappings.forEach(mapping => {
        const generated = p.generateStrategies(searchCtx, mapping);
        if (generated.length > 0) {
            extendedStrategies.push(...generated.map(s => ({
                strategy: s.strategy,
                url: s.url,
                mappingType: mapping.type,
                seasonUsed: mapping.mappedSeason,
                episodeUsed: mapping.mappedEpisode
            })));
        }
    });

    // If provider generated valid URLs, it has availability
    if (extendedStrategies.length > 0) {
        extendedStrategies.sort((a, b) => getStrategyPriority(b.strategy) - getStrategyPriority(a.strategy));
        
        // 5. Calculate AI Score (Rule 4, 6)
        let score = (100 - (p.priority * 10)); // Base inverse priority
        const dd = p.dynamicData;
        
        score += (dd.healthScore || 50); // Global Health (Rule 3)
        
        // Regional AI Weight
        if (originCountry && dd.countryWeights?.[originCountry]) score += dd.countryWeights[originCountry];
        if (originLang && dd.languageWeights?.[originLang]) score += dd.languageWeights[originLang];
        
        // Content Class AI Weight
        if (contentClass === "turkish" && dd.countryWeights?.["TR"]) score += dd.countryWeights["TR"];
        if (contentClass === "anime" && dd.countryWeights?.["JP"]) score += dd.countryWeights["JP"];
        if (contentClass === "kdrama" && dd.countryWeights?.["KR"]) score += dd.countryWeights["KR"];
        
        // Performance & UX AI
        if (dd.adsLevel === "high") score -= 30;
        else if (dd.adsLevel === "none") score += 20;
        
        const latency = dd.latencyMs || 500;
        if (latency < 300) score += 15;
        if (latency > 800) score -= 20;
        
        // User Preference AI Override (Rule 6)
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

  // 6. Rank by AI Score (Highest First)
  embedProviders.sort((a, b) => (b.dynamicScore || 0) - (a.dynamicScore || 0));

  let initialPlayback: ResolvedStream | null = null;
  
  if (type === "anime") {
     const consumetData = await fetchConsumetStream(tmdbId, season || 1, episode || 1);
     if (consumetData && consumetData.url) {
         initialPlayback = {
             providerId: "internal_direct",
             providerName: "Consumet (Auto)",
             priority: 0,
             isDirect: true,
             strategies: [{ strategy: "Consumet_HLS", url: consumetData.url, mappingType: "standard", seasonUsed: season || 1, episodeUsed: episode || 1 }],
             subtitles: consumetData.subtitles || []
         };
     }
  }

  return { providers: embedProviders, initialPlayback };
}
""")
