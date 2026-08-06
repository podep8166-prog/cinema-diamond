import { analyticsService, FailureReason, ProviderMetricsPayload } from "./analyticsService";

export interface TitleCache {
  tmdbId: string;
  season?: number;
  episode?: number;
  successfulProviderId: string;
  successfulStrategy?: string;
  timestamp?: number;
}

class ProviderHealthManager {
  private readonly TITLE_CACHE_KEY = "cd_provider_title_cache";
  private titleCache: Record<string, TitleCache> = {};
  
  // Phase 5: Session Protection
  private sessionState: {
    sessionId: string;
    attempts: Record<string, number>;
  } = { sessionId: "", attempts: {} };

  constructor() {
    this.load();
  }

  private load() {
    if (typeof window === "undefined") return;
    try {
      const savedCache = localStorage.getItem(this.TITLE_CACHE_KEY);
      if (savedCache) this.titleCache = JSON.parse(savedCache);
    } catch (e) {
      console.warn("Failed to load ProviderHealthManager state", e);
    }
  }

  private save() {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(this.TITLE_CACHE_KEY, JSON.stringify(this.titleCache));
    } catch (e) {}
  }

  private async pushTelemetry(providerId: string, event: "SUCCESS" | "FAILURE" | "UNKNOWN" | "MANUAL_SWITCH", reason?: FailureReason, loadTimeMs?: number) {
    // Send raw telemetry to backend for AI aggregation
    const payload: ProviderMetricsPayload = {
      providerId,
      successCount: event === "SUCCESS" ? 1 : 0,
      failureCount: event === "FAILURE" ? 1 : 0,
      timeoutCount: reason === "TIMEOUT" ? 1 : 0,
      offlineCount: reason === "PROVIDER_OFFLINE" ? 1 : 0,
      wrongEpisodeCount: reason === "WRONG_EPISODE" ? 1 : 0,
      subtitleFailures: reason === "SUBTITLE_NOT_FOUND" ? 1 : 0,
      adsReports: 0,
      averageLoadTime: loadTimeMs || 0,
      lastSuccess: event === "SUCCESS" ? Date.now() : null,
      lastFailure: event === "FAILURE" ? Date.now() : null,
      retryCount: this.sessionState.attempts[providerId] || 0,
      healthScore: 0 // Server calculates this
    };
    await analyticsService.syncProviderMetrics(payload);
  }

  public recordSuccess(providerId: string, loadTimeMs: number, tmdbId: string, season?: number, episode?: number, strategy?: string) {
    const cacheKey = `${tmdbId}-${season || 1}-${episode || 1}`;
    this.titleCache[cacheKey] = { 
        tmdbId, 
        season, 
        episode, 
        successfulProviderId: providerId,
        successfulStrategy: strategy,
        timestamp: Date.now()
    };
    this.save();
    this.pushTelemetry(providerId, "SUCCESS", undefined, loadTimeMs);
  }

  public recordUnknown(providerId: string, loadTimeMs: number) {
    this.pushTelemetry(providerId, "UNKNOWN", undefined, loadTimeMs);
  }

  public recordFailure(providerId: string, loadTimeMs: number, reason: FailureReason) {
    this.pushTelemetry(providerId, "FAILURE", reason, loadTimeMs);
  }

  public recordManualSwitch(providerId: string) {
    this.resetProviderAttempt(providerId); 
    this.pushTelemetry(providerId, "MANUAL_SWITCH");
  }

  public getCachedProvider(tmdbId: string, season?: number, episode?: number): string | null {
    const cacheKey = `${tmdbId}-${season || 1}-${episode || 1}`;
    return this.titleCache[cacheKey]?.successfulProviderId || null;
  }
  
  public getCachedStrategy(tmdbId: string, season?: number, episode?: number): string | null {
    const cacheKey = `${tmdbId}-${season || 1}-${episode || 1}`;
    return this.titleCache[cacheKey]?.successfulStrategy || null;
  }

  public initSession(tmdbId: string, season?: number, episode?: number) {
    const newSessionId = `${tmdbId}-${season || 1}-${episode || 1}`;
    if (this.sessionState.sessionId !== newSessionId) {
      this.sessionState = { sessionId: newSessionId, attempts: {} };
    }
  }

  public recordAttempt(providerId: string) {
    if (!this.sessionState.attempts[providerId]) {
      this.sessionState.attempts[providerId] = 0;
    }
    this.sessionState.attempts[providerId]++;
  }

  public resetProviderAttempt(providerId: string) {
    this.sessionState.attempts[providerId] = 0;
  }

  // Simplified candidate selection. Resolver already ranks perfectly.
  public getNextCandidate(providers: any[], currentIndex: number): number {
    const startIdx = currentIndex === -1 ? 0 : currentIndex + 1;
    for (let i = startIdx; i < providers.length; i++) {
       const p = providers[i];
       const attempts = this.sessionState.attempts[p.providerId] || 0;
       if (attempts < (p.retryLimit || 1) && p.state !== "OFFLINE") {
         return i;
       }
    }
    return -1;
  }
}

export const providerHealthManager = new ProviderHealthManager();
