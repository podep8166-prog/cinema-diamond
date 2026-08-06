import { logger } from "./logger";

export type FailureReason = 
  | "TIMEOUT" 
  | "HTTP_404" 
  | "HTTP_403" 
  | "PROVIDER_OFFLINE" 
  | "IFRAME_ERROR" 
  | "INVALID_MANIFEST" 
  | "WRONG_EPISODE" 
  | "SEARCH_FAILED" 
  | "SUBTITLE_NOT_FOUND" 
  | "UNKNOWN"
  | "FALSE_LOADING"
  | "MANUAL_SWITCH";

export interface ProviderMetricsPayload {
  providerId: string;
  successCount: number;
  failureCount: number;
  timeoutCount: number;
  offlineCount: number;
  wrongEpisodeCount: number;
  subtitleFailures: number;
  adsReports: number;
  averageLoadTime: number;
  lastSuccess: number | null;
  lastFailure: number | null;
  retryCount: number;
  healthScore: number;
}

export interface StrategyMetricsPayload {
  strategy: string;
  success: number;
  fail: number;
  averageLoad: number;
  moviesSuccess: number;
  tvSuccess: number;
  animeSuccess: number;
  turkishSuccess: number;
  kdramaSuccess: number;
  lastUpdated: number;
}

class AnalyticsService {
  public async syncProviderMetrics(payload: ProviderMetricsPayload) {
    // Write via API to prevent exposing Firestore direct access (Rule 9 Security)
    try {
      await fetch('/api/analytics/provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (e) {
      logger.error("AnalyticsService", "Failed to sync metrics via API", e);
    }
  }

  public async syncStrategyMetrics(payload: StrategyMetricsPayload) {
    try {
      await fetch('/api/analytics/strategy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (e) {
      logger.error("AnalyticsService", "Failed to sync strategy metrics", e);
    }
  }

  public async syncTraceLog(traceId: string, payload: any) {
    try {
      await fetch('/api/analytics/trace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ traceId, payload })
      });
    } catch (e) {}
  }
}

export const analyticsService = new AnalyticsService();
