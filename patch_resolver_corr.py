import re

file_path = r"c:\hager.move\src\lib\streamingResolver.ts"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Resolver Trace logic
resolver_trace = """import { resolveMetadata, ResolvedMetadata } from './metadataResolver';
import { providers, SearchContext, SearchStrategy } from './providers';
import { fetchConsumetStream, ConsumetSource, ConsumetSubtitle } from './consumet';
import { logger } from './logger';
import { classifyContent, ContentType } from './contentClassifier';
import { getAlternativeMapping, EpisodeMapping } from './alternativeMapping';

export interface TraceLog {
  metadataSource: string;
  cacheStatus: string;
  contentType: string;
  selectedProvider: string;
  searchStrategy: string;
  alternativeMapping: string;
  failureReason?: string;
  playbackSuccess: boolean;
  finalProvider: string;
  executionTimeMs: number;
}

export class ResolverTrace {
  private startTime = Date.now();
  public metadataSource = "";
  public cacheStatus = "";
  public contentType = "";
  private traces: string[] = [];

  public logMetadata(source: string, isCacheHit: boolean) {
    this.metadataSource = source;
    this.cacheStatus = isCacheHit ? "HIT" : "MISS";
    this.traces.push(`Metadata Cache -> ${this.cacheStatus}`);
    this.traces.push(`${source} -> SUCCESS`);
  }

  public logClassification(type: string) {
    this.contentType = type;
    this.traces.push(`Content Classifier -> ${type}`);
  }

  public logProviderSelection(providerName: string) {
    this.traces.push(`Provider -> ${providerName}`);
  }

  public logStrategyAttempt(strategy: string, mappingType: string, success: boolean, reason?: string) {
    this.traces.push(`Strategy -> ${strategy} (${mappingType})`);
    if (success) {
      this.traces.push(`SUCCESS`);
      this.traces.push(`Playback Started`);
    } else {
      this.traces.push(`FAILED${reason ? ' (' + reason + ')' : ''}`);
    }
  }

  public finishAndPrint() {
    if (process.env.NODE_ENV === "development") {
      const execTime = Date.now() - this.startTime;
      console.log(`\\n========== RESOLVER TRACE (${execTime}ms) ==========\\n` + this.traces.join("\\n↓\\n") + "\\n=======================================================\\n");
    }
  }
}

export const resolverTrace = new ResolverTrace();
"""
content = re.sub(r"import .* from './alternativeMapping';", resolver_trace, content, flags=re.DOTALL)

# 2. Modify ResolvedStream to include strategies instead of url/strategy
old_resolved = """export interface ResolvedStream {
  providerId: string;
  providerName: string;
  strategy?: string;
  url: string | null;
  priority: number;"""

new_resolved = """export interface ExtendedSearchStrategy extends SearchStrategy {
  mappingType: string;
}

export interface ResolvedStream {
  providerId: string;
  providerName: string;
  strategies: ExtendedSearchStrategy[];
  priority: number;"""
content = content.replace(old_resolved, new_resolved)

# 3. Update the loop that builds embedProviders to build strategies instead
old_embeds = """  // Map user-visible providers using multiple strategies and mappings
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

new_embeds = """  resolverTrace.logClassification(contentType);
  
  // Map user-visible providers sequentially without inflating streamCount
  for (const p of sortedProviders) {
    const extendedStrategies: ExtendedSearchStrategy[] = [];
    
    for (const mapping of mappings) {
      const generated = p.generateStrategies(searchCtx, mapping);
      for (const gen of generated) {
        if (gen.url) {
          extendedStrategies.push({
            strategy: gen.strategy,
            url: gen.url,
            mappingType: mapping.type
          });
        }
      }
    }

    if (extendedStrategies.length > 0) {
      embedProviders.push({
        providerId: p.id,
        providerName: p.name,
        strategies: extendedStrategies,
        priority: p.priority,
        timeout: p.timeout,
        retryLimit: p.retryLimit,
        state: "READY"
      });
    }
  }"""
content = content.replace(old_embeds, new_embeds)

# 4. Modify Consumet setup for initialPlayback
old_consumet = """        providerName: "Internal Direct Stream",
        url: defaultSource.url,
        priority: -1,"""

new_consumet = """        providerName: "Internal Direct Stream",
        strategies: [{ strategy: "Direct Extract", url: defaultSource.url, mappingType: "Consumet Native" }],
        priority: -1,"""
content = content.replace(old_consumet, new_consumet)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated streamingResolver.ts for Phase 6 Architecture Corrections")
