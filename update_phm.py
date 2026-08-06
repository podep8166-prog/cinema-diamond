import re

file_path = r"c:\hager.move\src\lib\ProviderHealthManager.ts"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update recordFailure signature and implementation
old_recordFailure = """  public recordFailure(providerId: string, loadTimeMs: number, isTimeout: boolean = false) {
    this.initStats(providerId);
    this.stats[providerId].failureCount += 1;
    if (isTimeout) {
      this.stats[providerId].timeoutCount += 1;
    }
    this.stats[providerId].totalLoadTimeMs += loadTimeMs;
    this.stats[providerId].lastFailure = Date.now();
    this.save();
    this.logAnalytics(isTimeout ? "TIMEOUT" : "FAILURE", providerId, loadTimeMs);
  }"""

new_recordFailure = """  public recordFailure(providerId: string, loadTimeMs: number, reason: string) {
    this.initStats(providerId);
    this.stats[providerId].failureCount += 1;
    if (reason === "TIMEOUT") {
      this.stats[providerId].timeoutCount += 1;
    }
    this.stats[providerId].totalLoadTimeMs += loadTimeMs;
    this.stats[providerId].lastFailure = Date.now();
    this.save();
    
    // Phase 5: Log exact failure reason
    this.logAnalytics(`FAIL_${reason}`, providerId, loadTimeMs);
  }"""
content = content.replace(old_recordFailure, new_recordFailure)

# 2. Add Session Protection state
session_state = """  private titleCache: Record<string, TitleCache> = {};
  
  // Phase 5: Session Protection
  private sessionState: {
    sessionId: string;
    attempts: Record<string, number>;
  } = { sessionId: "", attempts: {} };"""
content = content.replace("  private titleCache: Record<string, TitleCache> = {};", session_state)

# 3. Add Session methods
session_methods = """  public initSession(tmdbId: string, season?: number, episode?: number) {
    const newSessionId = `${tmdbId}-${season || 1}-${episode || 1}`;
    if (this.sessionState.sessionId !== newSessionId) {
      this.sessionState = {
        sessionId: newSessionId,
        attempts: {}
      };
      this.logAnalytics("SESSION_RESET", "system", 0);
    }
  }

  public recordAttempt(providerId: string) {
    if (!this.sessionState.attempts[providerId]) {
      this.sessionState.attempts[providerId] = 0;
    }
    this.sessionState.attempts[providerId]++;
  }

  public resetProviderAttempt(providerId: string) {
    // For manual switches, we reset the attempt count so it can be retried
    this.sessionState.attempts[providerId] = 0;
  }"""
content = content.replace("  private logAnalytics(type: string, providerId: string, timeMs: number) {", session_methods + "\n\n  private logAnalytics(type: string, providerId: string, timeMs: number) {")

# 4. Update getNextCandidate
old_get_next = """  public getNextCandidate(providersLength: number, currentIndex: number): number {
    const nextIdx = currentIndex === -1 ? 0 : currentIndex + 1;
    return nextIdx < providersLength ? nextIdx : -1;
  }"""

new_get_next = """  /**
   * Phase 5 Smart Failover Candidate Selection
   * Never visits the same provider more times than its retryLimit in a single session.
   */
  public getNextCandidate(providers: any[], currentIndex: number): number {
    const startIdx = currentIndex === -1 ? 0 : currentIndex + 1;
    
    // Test every available provider sequentially, wrapping around if necessary,
    // until we find one that hasn't exhausted its retryLimit
    for (let i = 0; i < providers.length; i++) {
       const checkIdx = (startIdx + i) % providers.length;
       const p = providers[checkIdx];
       const attempts = this.sessionState.attempts[p.providerId] || 0;
       
       if (attempts < (p.retryLimit || 1) && p.state !== "DISABLED" && p.state !== "OFFLINE") {
         return checkIdx;
       }
    }
    return -1; // Exhausted all providers and retries
  }"""
content = content.replace(old_get_next, new_get_next)

# 5. Log manual switch properly
old_manual = """  public recordManualSwitch(providerId: string) {
    this.initStats(providerId);
    this.stats[providerId].manualSwitchCount += 1;
    this.save();
    this.logAnalytics("MANUAL_SWITCH", providerId, 0);
  }"""

new_manual = """  public recordManualSwitch(providerId: string) {
    this.initStats(providerId);
    this.stats[providerId].manualSwitchCount += 1;
    this.save();
    this.resetProviderAttempt(providerId); // Reset attempts on manual switch
    this.logAnalytics("MANUAL_SWITCH", providerId, 0);
  }"""
content = content.replace(old_manual, new_manual)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated ProviderHealthManager.ts for Phase 5 Smart Failover")
