import os

def write_file(path, content):
    with open(path, "w", encoding="utf-8") as f:
        f.write(content.strip() + "\n")
    print(f"Wrote {path}")

# 1. ProviderHealthManager.ts
write_file(r"c:\hager.move\src\lib\ProviderHealthManager.ts", """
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
""")

# 2. SmartPlayer.tsx
write_file(r"c:\hager.move\src\components\player\SmartPlayer.tsx", """\"use client\";

import { useState, useEffect, useRef, useCallback, memo } from "react";
import { Server, PlayCircle, RefreshCw, WifiOff, Maximize, Minimize, Monitor, X, Share2, Link as LinkIcon, Loader2, Info } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { providerHealthManager } from "@/lib/ProviderHealthManager";
import { type ResolvedStream } from "@/lib/streamingResolver";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { saveWatchHistory, getHistoryEntry } from "@/lib/history";
import { FailureReason } from "@/lib/analyticsService";
import PlayerDebugPanel from "./PlayerDebugPanel";
import HlsPlayer from "./HlsPlayer";

interface SmartPlayerProps {
  tmdbId: string;
  type: "movie" | "tv" | "anime";
  season?: number;
  episode?: number;
  title?: string;
  year?: number | string;
  poster?: string;
  backdrop?: string;
  runtime?: number;
}

const SmartPlayer = memo(function SmartPlayer({ tmdbId, type, season = 1, episode = 1, title = "Video Player", year, poster, backdrop, runtime }: SmartPlayerProps) {
  const [user, setUser] = useState<any>(null);
  
  const [sortedProviders, setSortedProviders] = useState<ResolvedStream[]>([]);
  const [currentProvider, setCurrentProvider] = useState<ResolvedStream | null>(null);
  const [isResolving, setIsResolving] = useState(true);

  const [isClientLoaded, setIsClientLoaded] = useState(false);
  const [providerIndex, setProviderIndex] = useState(-1);
  const [strategyIndex, setStrategyIndex] = useState(0);
  const [hasExhaustedAll, setHasExhaustedAll] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [iframeKey, setIframeKey] = useState(0);
  const [isOffline, setIsOffline] = useState(false);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isTheater, setIsTheater] = useState(false);

  const [showResumePrompt, setShowResumePrompt] = useState(false);
  const [historySeason, setHistorySeason] = useState<number | null>(null);
  const [historyEpisode, setHistoryEpisode] = useState<number | null>(null);

  const playbackVerifiedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const loadStartRef = useRef<number>(Date.now());
  const fallbackTimerRef = useRef<NodeJS.Timeout | null>(null);
  const stableWatchTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    let mounted = true;
    setIsResolving(true);
    setSortedProviders([]);
    setCurrentProvider(null);
    setProviderIndex(-1);
    setHasExhaustedAll(false);
    setIsClientLoaded(false);
    
    providerHealthManager.initSession(tmdbId, season, episode);
    
    // AI Resolver Backend Handles All Ranking (Rule 15)
    const cachedProviderId = providerHealthManager.getCachedProvider(tmdbId, season, episode) || "";
    const cachedStrategy = providerHealthManager.getCachedStrategy(tmdbId, season, episode) || "";
    
    fetch(`/api/resolve?id=${tmdbId}&type=${type}&season=${season}&episode=${episode}&preferred=${cachedProviderId}`)
      .then(res => res.json())
      .then(data => {
        if (!mounted) return;
        if (data && data.providers && data.providers.length > 0) {
          let providersList = data.providers;
          // Inject Consumet (Bug B)
          if (data.initialPlayback && data.initialPlayback.providerId === "internal_direct") {
             providersList = [data.initialPlayback, ...providersList];
          }

          setSortedProviders(providersList);
          
          // Simply take the 0th element since Resolver perfectly ranked it!
          setProviderIndex(0);
          setCurrentProvider(providersList[0]);
          
          let startStrategyIdx = 0;
          if (cachedProviderId === providersList[0].providerId && cachedStrategy) {
             const sIdx = providersList[0].strategies?.findIndex((s: any) => s.strategy === cachedStrategy);
             if (sIdx !== -1) startStrategyIdx = sIdx;
          }
          setStrategyIndex(startStrategyIdx);
          
          providerHealthManager.recordAttempt(providersList[0].providerId);
          setIsClientLoaded(true);
        } else {
          setSortedProviders([]);
          setCurrentProvider(null);
          setHasExhaustedAll(true);
          setIsClientLoaded(true);
        }
        setIsResolving(false);
      }).catch(err => {
        if (mounted) {
          setSortedProviders([]);
          setCurrentProvider(null);
          setHasExhaustedAll(true);
          setIsClientLoaded(true);
          setIsResolving(false);
        }
      });

    return () => { mounted = false; };
  }, [tmdbId, type, season, episode]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, setUser);
    return () => unsub();
  }, []);

  useEffect(() => {
    try {
      if (localStorage.getItem("cd_player_theater") === "true") setIsTheater(true);
    } catch (e) {}
  }, []);

  useEffect(() => {
    const checkHistory = async () => {
      if (!user) return;
      const historyEntry = await getHistoryEntry(user.uid, tmdbId);
      if (historyEntry && type === "tv" && historyEntry.season && historyEntry.episode) {
          if (historyEntry.season !== season || historyEntry.episode !== episode) {
            setHistorySeason(historyEntry.season);
            setHistoryEpisode(historyEntry.episode);
            setShowResumePrompt(true);
          }
      }
    };
    if (user) checkHistory();
  }, [user, tmdbId, type, season, episode]);
  
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    setIsOffline(!navigator.onLine);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const attemptNextProvider = useCallback((reason: FailureReason) => {
    if (isOffline || !currentProvider) return;
    
    if (currentProvider.strategies && strategyIndex + 1 < currentProvider.strategies.length) {
      setStrategyIndex(prev => prev + 1);
      playbackVerifiedRef.current = false;
      setIsLoading(true);
      loadStartRef.current = Date.now();
      return;
    }

    providerHealthManager.recordFailure(currentProvider.providerId, Date.now() - loadStartRef.current, reason);
    
    const nextIdx = providerHealthManager.getNextCandidate(sortedProviders, providerIndex);
    
    if (nextIdx !== -1) {
      setProviderIndex(nextIdx);
      setCurrentProvider(sortedProviders[nextIdx]);
      setStrategyIndex(0);
      providerHealthManager.recordAttempt(sortedProviders[nextIdx].providerId);
      playbackVerifiedRef.current = false;
      setIsLoading(true);
      loadStartRef.current = Date.now();
    } else {
      setHasExhaustedAll(true);
      setIsLoading(false);
    }
  }, [providerIndex, sortedProviders, currentProvider, strategyIndex, isOffline]);

  useEffect(() => {
    setHasExhaustedAll(false);
    playbackVerifiedRef.current = false;
    setIsLoading(true);
    setIframeKey(prev => prev + 1);
    loadStartRef.current = Date.now();
  }, [tmdbId, season, episode]);

  useEffect(() => {
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    if (isLoading && !hasExhaustedAll && !isOffline && currentProvider) {
      const timeoutMs = currentProvider.timeout || 8000;
      fallbackTimerRef.current = setTimeout(() => {
        attemptNextProvider("TIMEOUT");
      }, timeoutMs);
    }
    return () => {
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    };
  }, [isLoading, hasExhaustedAll, isOffline, attemptNextProvider, currentProvider]);

  const triggerHistorySave = useCallback(() => {
    if (!user || !currentProvider) return;
    saveWatchHistory(user.uid, {
      tmdbId, mediaType: type, title: title || "Unknown", poster: poster || "", backdrop: backdrop || "",
      releaseYear: String(year || ""), ...(runtime != null && { runtime }), ...(type === "tv" && season != null && { season }),
      ...(type === "tv" && episode != null && { episode }), provider: currentProvider.providerName,
      lastWatched: Date.now(), updatedAt: Date.now()
    });
  }, [user, currentProvider, tmdbId, type, title, poster, backdrop, year, runtime, season, episode]);

  const handleIframeLoad = useCallback(() => {
    if (!isLoading) return;
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    setIsLoading(false);
    
    if (currentProvider) {
      if (stableWatchTimerRef.current) clearTimeout(stableWatchTimerRef.current);
      const validationTimeout = currentProvider.timeout || 8000;
      stableWatchTimerRef.current = setTimeout(() => {
        if (!playbackVerifiedRef.current) {
            providerHealthManager.recordUnknown(currentProvider.providerId, Date.now() - loadStartRef.current);
        } else {
            providerHealthManager.recordSuccess(currentProvider.providerId, Date.now() - loadStartRef.current, tmdbId, season, episode, currentProvider.strategies?.[strategyIndex]?.strategy);
            triggerHistorySave();
        }
      }, validationTimeout);
    }
  }, [isLoading, currentProvider, strategyIndex, tmdbId, season, episode, triggerHistorySave]);

  const manualChangeProvider = useCallback((index: number) => {
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    if (stableWatchTimerRef.current) clearTimeout(stableWatchTimerRef.current);
    
    if (currentProvider) {
      providerHealthManager.recordManualSwitch(currentProvider.providerId);
    }
    
    setProviderIndex(index);
    setCurrentProvider(sortedProviders[index]);
    setStrategyIndex(0);
    providerHealthManager.recordAttempt(sortedProviders[index].providerId);
    setHasExhaustedAll(false);
    playbackVerifiedRef.current = false;
    setIsLoading(true);
    // REMOVED: setIframeKey to fix Fullscreen Exit Bug
    loadStartRef.current = Date.now();
  }, [currentProvider, sortedProviders]);

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  useEffect(() => {
    return () => { if (stableWatchTimerRef.current) clearTimeout(stableWatchTimerRef.current); };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) await containerRef.current.requestFullscreen();
      else await document.exitFullscreen();
    } catch (err) {}
  }, []);

  const toggleTheater = useCallback(() => {
    if (isFullscreen) toggleFullscreen();
    setIsTheater(prev => {
      const nextState = !prev;
      try { localStorage.setItem("cd_player_theater", nextState.toString()); } catch (e) {}
      return nextState;
    });
  }, [isFullscreen, toggleFullscreen]);

  let wrapperClasses = "relative w-full aspect-video bg-black overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.7)] border border-white/10 ring-1 ring-white/5 transition-all duration-500 ease-out rounded-2xl group";
  if (isFullscreen) wrapperClasses = "relative w-screen h-screen bg-black overflow-hidden group";
  else if (isTheater) wrapperClasses = "relative w-[100vw] h-[56.25vw] max-h-[85vh] bg-black overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.8)] border-y border-white/10 transition-all duration-500 ease-out group ml-[calc(-50vw+50%)] rounded-none md:rounded-3xl md:w-[96vw] md:ml-[calc(-48vw+50%)]";

  if (isResolving || !isClientLoaded) {
    return <div className="w-full aspect-video bg-black/50 rounded-2xl animate-pulse flex items-center justify-center border border-white/5 shadow-2xl">
      <Loader2 className="w-8 h-8 text-primary animate-spin" />
      <span className="ml-3 text-silver font-medium text-sm">AI Optimizing Streams...</span>
    </div>;
  }

  return (
    <div className="w-full flex flex-col gap-4">
      <div ref={containerRef} className={wrapperClasses}>
        
        {isLoading && !hasExhaustedAll && currentProvider && (
            <motion.div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md pointer-events-none">
              <Loader2 className="w-8 h-8 text-primary animate-spin mb-4" />
              <p className="text-white font-bold">Connecting to {currentProvider.providerName}</p>
            </motion.div>
        )}

        {hasExhaustedAll && (
            <motion.div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-gradient-to-br from-background to-card p-8 text-center">
              <WifiOff className="w-10 h-10 text-danger mb-4" />
              <h3 className="text-2xl font-bold text-white mb-3">Stream Unavailable</h3>
              <p className="text-silver mb-8">All servers timed out. Try again later.</p>
              <div className="flex flex-wrap gap-4 items-center justify-center">
                {sortedProviders.map((p, idx) => (
                  <button key={p.providerId} onClick={() => manualChangeProvider(idx)} className="px-6 py-3 rounded-xl bg-surface border border-white/10 text-white font-bold pointer-events-auto">
                    Retry {p.providerName}
                  </button>
                ))}
              </div>
            </motion.div>
        )}

        {!hasExhaustedAll && currentProvider?.isDirect ? (
          <div className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ${isLoading ? "opacity-0" : "opacity-100"}`}>
            <HlsPlayer 
              src={currentProvider.strategies?.[strategyIndex]?.url || ""} 
              onLoad={() => handleIframeLoad()} 
              onError={(reason) => attemptNextProvider(reason || "PROVIDER_OFFLINE")}
              onPlaying={() => { playbackVerifiedRef.current = true; }} 
            />
          </div>
        ) : !hasExhaustedAll && currentProvider ? (
          <iframe
            key={`${iframeKey}-${season}-${episode}`}
            src={currentProvider.strategies?.[strategyIndex]?.url || ""}
            className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ${isLoading ? "opacity-0" : "opacity-100"}`}
            allowFullScreen
            onLoad={() => handleIframeLoad()}
            onError={() => attemptNextProvider("PROVIDER_OFFLINE")}
          />
        ) : null}
      </div>

      {!isFullscreen && (
        <div className="flex flex-col gap-4 px-1 mt-2">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-3 rounded-2xl bg-surface/50 border border-white/5">
              <div className="flex flex-wrap items-center justify-center gap-2 w-full sm:w-auto">
              {sortedProviders.map((provider, index) => (
                <button
                  key={provider.providerId}
                  onClick={() => manualChangeProvider(index)}
                  className={`px-4 py-2 rounded-xl text-sm font-bold transition-all border flex items-center gap-2
                    ${providerIndex === index
                      ? "bg-primary text-[#F5F5F5] border-primary shadow-[0_0_15px_rgba(139,92,246,0.3)]"
                      : "bg-surface border-white/10 text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-white/5"
                    }`}
                >
                  {index === 0 && <span className="text-xs bg-white/20 px-1.5 py-0.5 rounded text-white font-black">⭐ BEST</span>}
                  {provider.providerName}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-center gap-2 w-full sm:w-auto">
              <button onClick={() => manualChangeProvider(providerIndex)} className="p-2.5 rounded-xl bg-surface hover:bg-white/10 text-[#A1A1AA] hover:text-[#F5F5F5]">
                <RefreshCw className="w-5 h-5" />
              </button>
              <button onClick={toggleTheater} className="px-4 py-2.5 rounded-xl bg-surface hover:bg-white/10 text-[#A1A1AA] hover:text-[#F5F5F5] transition-all hidden md:flex items-center gap-2">
                {isTheater ? <X className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
              </button>
              <button onClick={toggleFullscreen} className="p-2.5 rounded-xl bg-primary text-white">
                {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export default SmartPlayer;
""")
