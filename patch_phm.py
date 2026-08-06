import os

path = r"c:\hager.move\src\lib\ProviderHealthManager.ts"

with open(path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Import AnalyticsService and FailureReason
import_str = """import { analyticsService, FailureReason, ProviderMetricsPayload } from "./analyticsService";

export interface ProviderStats {
  id: string;
  successCount: number;
  failureCount: number;
  timeoutCount: number;
  offlineCount: number;
  wrongEpisodeCount: number;
  subtitleFailures: number;
  adsReports: number;
  manualSwitchCount: number;
  totalLoadTimeMs: number;
  lastSuccess: number | null;
  lastFailure: number | null;
}"""
content = content.replace("export interface ProviderStats {\n  id: string;\n  successCount: number;\n  failureCount: number;\n  timeoutCount: number;\n  manualSwitchCount: number;\n  totalLoadTimeMs: number;\n  lastSuccess: number | null;\n  lastFailure: number | null;\n}", import_str)

# 2. Add debounced sync logic
class_start = "class ProviderHealthManager {"
debounce_logic = """class ProviderHealthManager {
  private readonly STATS_KEY = "cd_provider_health_stats";
  private readonly TITLE_CACHE_KEY = "cd_provider_title_cache";

  private stats: Record<string, ProviderStats> = {};
  private titleCache: Record<string, TitleCache> = {};
  
  private syncTimeout: NodeJS.Timeout | null = null;
  
  // Phase 5: Session Protection
  private sessionState: {
    sessionId: string;
    attempts: Record<string, number>;
  } = { sessionId: "", attempts: {} };"""
content = content.replace("class ProviderHealthManager {\n  private readonly STATS_KEY = \"cd_provider_health_stats\";\n  private readonly TITLE_CACHE_KEY = \"cd_provider_title_cache\";\n\n  private stats: Record<string, ProviderStats> = {};\n  private titleCache: Record<string, TitleCache> = {};\n  \n  // Phase 5: Session Protection\n  private sessionState: {\n    sessionId: string;\n    attempts: Record<string, number>;\n  } = { sessionId: \"\", attempts: {} };", debounce_logic)


# 3. Add window unload listener and triggerSync
init_stats_start = "  private initStats(id: string) {"
sync_logic = """  private triggerSync(immediate = false) {
    if (this.syncTimeout) clearTimeout(this.syncTimeout);
    
    if (immediate) {
      this.flushToFirestore();
    } else {
      this.syncTimeout = setTimeout(() => {
        this.flushToFirestore();
      }, 5000); // 5 second debounce
    }
  }

  private async flushToFirestore() {
    for (const [providerId, stat]] of Object.entries(this.stats)) {
      const stats = this.getStats(providerId);
      const payload: ProviderMetricsPayload = {
        providerId: stat.id,
        successCount: stat.successCount,
        failureCount: stat.failureCount,
        timeoutCount: stat.timeoutCount,
        offlineCount: stat.offlineCount,
        wrongEpisodeCount: stat.wrongEpisodeCount,
        subtitleFailures: stat.subtitleFailures,
        adsReports: stat.adsReports,
        averageLoadTime: stats.averageLoadTime,
        lastSuccess: stat.lastSuccess,
        lastFailure: stat.lastFailure,
        retryCount: this.sessionState.attempts[providerId] || 0,
        healthScore: this.getReliabilityScore(providerId)
      };
      await analyticsService.syncProviderMetrics(payload);
    }
  }

  private initStats(id: string) {"""
content = content.replace(init_stats_start, sync_logic)


# 4. Modify load() to attach beforeunload
load_start = """      const savedCache = localStorage.getItem(this.TITLE_CACHE_KEY);
      if (savedCache) this.titleCache = JSON.parse(savedCache);
    } catch (e) {
      console.warn("Failed to load ProviderHealthManager state", e);
    }
  }"""
load_end = """      const savedCache = localStorage.getItem(this.TITLE_CACHE_KEY);
      if (savedCache) this.titleCache = JSON.parse(savedCache);
      
      window.addEventListener("beforeunload", () => {
        this.triggerSync(true);
      });
    } catch (e) {
      console.warn("Failed to load ProviderHealthManager state", e);
    }
  }"""
content = content.replace(load_start, load_end)


# 5. Fix initStats fields
old_init = """        timeoutCount: 0,
        manualSwitchCount: 0,"""
new_init = """        timeoutCount: 0,
        offlineCount: 0,
        wrongEpisodeCount: 0,
        subtitleFailures: 0,
        adsReports: 0,
        manualSwitchCount: 0,"""
content = content.replace(old_init, new_init)

# 6. Change recordFailure signature to use FailureReason
content = content.replace("public recordFailure(providerId: string, loadTimeMs: number, reason: string) {", "public recordFailure(providerId: string, loadTimeMs: number, reason: FailureReason) {")

# Add specific failure reasons increment
fail_replace = """    if (reason === "TIMEOUT") {
      this.stats[providerId].timeoutCount += 1;
    }"""
fail_new = """    if (reason === "TIMEOUT") {
      this.stats[providerId].timeoutCount += 1;
    } else if (reason === "PROVIDER_OFFLINE") {
      this.stats[providerId].offlineCount += 1;
    } else if (reason === "WRONG_EPISODE") {
      this.stats[providerId].wrongEpisodeCount += 1;
    } else if (reason === "SUBTITLE_NOT_FOUND") {
      this.stats[providerId].subtitleFailures += 1;
    }"""
content = content.replace(fail_replace, fail_new)


# 7. Add triggerSync calls
content = content.replace("this.logAnalytics(\"SUCCESS\", providerId, loadTimeMs);", "this.logAnalytics(\"SUCCESS\", providerId, loadTimeMs);\n    this.triggerSync();")
content = content.replace("this.logAnalytics(`FAIL_${reason}`, providerId, loadTimeMs);", "this.logAnalytics(`FAIL_${reason}`, providerId, loadTimeMs);\n    this.triggerSync();")
content = content.replace("this.logAnalytics(\"MANUAL_SWITCH\", providerId, 0);", "this.logAnalytics(\"MANUAL_SWITCH\", providerId, 0);\n    this.triggerSync(true);")


with open(path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated ProviderHealthManager.ts")
