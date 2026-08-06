import os

content = """\"use client\";

import { useState, useEffect, useRef, useCallback, memo, useMemo } from "react";
import { Server, PlayCircle, RefreshCw, Wifi, WifiOff, ChevronRight, Maximize, Minimize, Monitor, X, ArrowLeft, Share2, Link as LinkIcon, Loader2, Play } from "lucide-react";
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

  // ── 2. Player State ──
  const [isClientLoaded, setIsClientLoaded] = useState(false);
  const [providerIndex, setProviderIndex] = useState(-1);
  const [strategyIndex, setStrategyIndex] = useState(0);
  const [hasExhaustedAll, setHasExhaustedAll] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [iframeKey, setIframeKey] = useState(0);
  const [isOffline, setIsOffline] = useState(false);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isTheater, setIsTheater] = useState(false);

  // Continue Watching Resume State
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
    // Reset state fully on mount / episode change
    setIsResolving(true);
    setSortedProviders([]);
    setCurrentProvider(null);
    setProviderIndex(-1);
    setHasExhaustedAll(false);
    setIsClientLoaded(false);
    
    // Phase 5: Initialize session protection
    providerHealthManager.initSession(tmdbId, season, episode);
    
    fetch(`/api/resolve?id=${tmdbId}&type=${type}&season=${season}&episode=${episode}`)
      .then(res => res.json())
      .then(data => {
        if (!mounted) return;
        if (data && data.providers && data.providers.length > 0) {
          let providersList = data.providers;
          // Fix Bug B: Inject internal_direct into providers if it exists!
          if (data.initialPlayback && data.initialPlayback.providerId === "internal_direct") {
             providersList = [data.initialPlayback, ...providersList];
          }

          let bestIdx = 0;
          let startStrategyIdx = 0;

          // Fix Bug A: Apply Health Manager logic synchronously before setting state
          const cachedProviderId = providerHealthManager.getCachedProvider(tmdbId, season, episode);
          const cachedStrategy = providerHealthManager.getCachedStrategy(tmdbId, season, episode);

          if (cachedProviderId) {
            bestIdx = providersList.findIndex((p: any) => p.providerId === cachedProviderId);
            if (bestIdx !== -1 && cachedStrategy) {
                const sIdx = providersList[bestIdx].strategies?.findIndex((s: any) => s.strategy === cachedStrategy);
                if (sIdx !== -1) startStrategyIdx = sIdx;
            }
          }
          
          if (bestIdx === -1 || !cachedProviderId) {
            let bestScore = -1;
            bestIdx = 0;
            providersList.forEach((p: any, i: number) => {
              const score = providerHealthManager.getReliabilityScore(p.providerId);
              if (score > bestScore) {
                bestScore = score;
                bestIdx = i;
              }
            });
          }

          setSortedProviders(providersList);
          
          if (bestIdx !== -1) {
            setProviderIndex(bestIdx);
            setCurrentProvider(providersList[bestIdx]);
            setStrategyIndex(startStrategyIdx);
            providerHealthManager.recordAttempt(providersList[bestIdx].providerId);
          }
          setIsClientLoaded(true);
        } else {
          setSortedProviders([]);
          setCurrentProvider(null);
          setHasExhaustedAll(true);
          setIsClientLoaded(true);
        }
        setIsResolving(false);
      }).catch(err => {
        console.error(err);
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

  // Load Theater Preference
  useEffect(() => {
    try {
      const savedTheater = localStorage.getItem("cd_player_theater");
      if (savedTheater === "true") setIsTheater(true);
    } catch (e) {}
  }, []);

  // Check history for Resume prompt
  useEffect(() => {
    const checkHistory = async () => {
      if (!user) return;
      const historyEntry = await getHistoryEntry(user.uid, tmdbId);
      if (historyEntry) {
        if (type === "tv" && historyEntry.season && historyEntry.episode) {
          if (historyEntry.season !== season || historyEntry.episode !== episode) {
            setHistorySeason(historyEntry.season);
            setHistoryEpisode(historyEntry.episode);
            setShowResumePrompt(true);
          }
        }
      }
    };
    if (user) checkHistory();
  }, [user, tmdbId, type, season, episode]);
  
  // Handle Online/Offline Status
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

  // ── 3. Source Validator & Auto-Fallback ──
  const attemptNextProvider = useCallback((reason: FailureReason) => {
    if (isOffline) return;
    if (!currentProvider) return;
    
    const strategy = currentProvider.strategies[strategyIndex];
    if (strategy) {
        import("@/lib/logger").then(({ logger }) => {
            logger.info("ResolverTrace", `Strategy -> ${strategy.strategy} (${strategy.mappingType}) FAILED (${reason})`);
        });
    }

    // Check if we have more strategies for the CURRENT provider
    if (currentProvider.strategies && strategyIndex + 1 < currentProvider.strategies.length) {
      setStrategyIndex(prev => prev + 1);
      playbackVerifiedRef.current = false;
      setIsLoading(true);
      loadStartRef.current = Date.now();
      return;
    }

    // Log failure and record in HealthManager (only when provider is exhausted)
    providerHealthManager.recordFailure(currentProvider.providerId, Date.now() - loadStartRef.current, reason);
    
    const nextIdx = providerHealthManager.getNextCandidate(sortedProviders, providerIndex);
    
    if (nextIdx !== -1) {
      setProviderIndex(nextIdx);
      setCurrentProvider(sortedProviders[nextIdx]);
      setStrategyIndex(0); // Reset strategy index for new provider
      providerHealthManager.recordAttempt(sortedProviders[nextIdx].providerId);
      playbackVerifiedRef.current = false;
      setIsLoading(true);
      loadStartRef.current = Date.now();
    } else {
      setHasExhaustedAll(true);
      setIsLoading(false);
    }
  }, [providerIndex, sortedProviders, currentProvider, strategyIndex, isOffline]);

  // Skip offline or invalid providers
  useEffect(() => {
    const activeUrl = currentProvider?.strategies?.[strategyIndex]?.url || null;
    if (currentProvider && (activeUrl === null || currentProvider.state === "OFFLINE") && !hasExhaustedAll && !isLoading) {
      attemptNextProvider("PROVIDER_OFFLINE");
    } else if (currentProvider && (activeUrl === null || currentProvider.state === "OFFLINE") && isLoading) {
      attemptNextProvider("PROVIDER_OFFLINE");
    }
  }, [currentProvider, strategyIndex, attemptNextProvider, hasExhaustedAll, isLoading]);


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
      // Phase 5 Preparation: Read timeout from Provider Registry, fallback to 8000
      const timeoutMs = currentProvider.timeout || 8000;
      fallbackTimerRef.current = setTimeout(() => {
        attemptNextProvider("TIMEOUT");
      }, timeoutMs);
    }
    return () => {
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    };
  }, [isLoading, hasExhaustedAll, isOffline, attemptNextProvider, currentProvider]);

  // Watch History Logic: Only save after 15 seconds of STABLE playback
  const triggerHistorySave = useCallback(() => {
    if (!user || !currentProvider) return;
    saveWatchHistory(user.uid, {
      tmdbId,
      mediaType: type,
      title: title || "Unknown",
      poster: poster || "",
      backdrop: backdrop || "",
      releaseYear: String(year || ""),
      ...(runtime != null && { runtime }),
      ...(type === "tv" && season != null && { season }),
      ...(type === "tv" && episode != null && { episode }),
      provider: currentProvider.providerName,
      lastWatched: Date.now(),
      updatedAt: Date.now()
    });
  }, [user, currentProvider, tmdbId, type, title, poster, backdrop, year, runtime, season, episode]);

  const handleIframeLoad = useCallback(() => {
    if (!isLoading) return;
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    setIsLoading(false);
    
    if (currentProvider) {
      const strategy = currentProvider.strategies[strategyIndex];
      if (strategy) {
          import("@/lib/logger").then(({ logger }) => {
              logger.info("ResolverTrace", `Strategy -> ${strategy.strategy} (${strategy.mappingType}) SUCCESS`);
          });
      }
      
      if (stableWatchTimerRef.current) clearTimeout(stableWatchTimerRef.current);
      
      // Wait for provider validation timeout from config
      const validationTimeout = currentProvider.timeout || 8000;
      stableWatchTimerRef.current = setTimeout(() => {
        if (!playbackVerifiedRef.current) {
            // Playback cannot be verified -> record UNKNOWN
            // UNKNOWN must remain UNKNOWN unless a deterministic failure occurs.
            providerHealthManager.recordUnknown(currentProvider.providerId, Date.now() - loadStartRef.current);
        } else {
            // Verified -> record success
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
    loadStartRef.current = Date.now();
  }, [currentProvider, sortedProviders]);

  // ── 4. Fullscreen Protection ──
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  useEffect(() => {
    return () => {
      if (stableWatchTimerRef.current) clearTimeout(stableWatchTimerRef.current);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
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

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      alert("Link copied to clipboard!");
    } catch (err) {}
  }, []);

  let wrapperClasses = "relative w-full aspect-video bg-black overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.7)] border border-white/10 ring-1 ring-white/5 transition-all duration-500 ease-out rounded-2xl group";
  if (isFullscreen) {
    wrapperClasses = "relative w-screen h-screen bg-black overflow-hidden group";
  } else if (isTheater) {
    wrapperClasses = "relative w-[100vw] h-[56.25vw] max-h-[85vh] bg-black overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.8)] border-y border-white/10 transition-all duration-500 ease-out group ml-[calc(-50vw+50%)] rounded-none md:rounded-3xl md:w-[96vw] md:ml-[calc(-48vw+50%)]";
  }

  const loadingMessages = ["Preparing Stream...", "Loading Provider...", "Checking Source...", "Trying Backup...", "Almost Ready..."];
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);

  useEffect(() => {
    if (!isLoading) return;
    const interval = setInterval(() => {
      setLoadingMessageIndex(prev => (prev + 1) % loadingMessages.length);
    }, 2000);
    return () => clearInterval(interval);
  }, [isLoading, loadingMessages.length]);

  const nextProvider = providerIndex !== -1 ? sortedProviders[providerIndex + 1] : sortedProviders[0];
  const nextProviderUrl = nextProvider ? nextProvider.strategies?.[0]?.url : null;

  if (isResolving || !isClientLoaded) {
    return <div className="w-full aspect-video bg-black/50 rounded-2xl animate-pulse flex items-center justify-center border border-white/5 shadow-2xl">
      <Loader2 className="w-8 h-8 text-primary animate-spin" />
      <span className="ml-3 text-silver font-medium text-sm">Resolving Streams...</span>
    </div>;
  }

  return (
    <div className="w-full flex flex-col gap-4">
      {nextProviderUrl && (
        <>
          <link rel="dns-prefetch" href={new URL(nextProviderUrl).origin} />
          <link rel="preconnect" href={new URL(nextProviderUrl).origin} crossOrigin="anonymous" />
          <link rel="prefetch" href={nextProviderUrl} as="document" />
        </>
      )}

      {!isFullscreen && !isTheater && (
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full animate-pulse ${isOffline ? 'bg-danger' : 'bg-primary'}`} />
            <span className="text-[#A1A1AA] text-sm font-bold">
              {type === "tv" || type === "anime" ? `Season ${season} · Episode ${episode}` : `Quality: HD`}
            </span>
          </div>
          {isOffline && <span className="text-danger font-bold text-xs flex items-center gap-1"><WifiOff className="w-3 h-3" /> No Internet Connection</span>}
        </div>
      )}

      <div ref={containerRef} className={wrapperClasses}>
        <AnimatePresence>
          {isOffline && !isLoading && (
             <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md"
             >
               <WifiOff className="w-12 h-12 text-danger mb-4" />
               <h3 className="text-xl font-bold text-white mb-2">No Internet Connection</h3>
               <p className="text-silver/80 text-sm">Waiting for network to reconnect...</p>
             </motion.div>
          )}
          
          {isLoading && !hasExhaustedAll && currentProvider && (
            <motion.div
              key="loader"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md pointer-events-none"
            >
              <div className="relative w-20 h-20 mb-6">
                <div className="absolute inset-0 rounded-full border-4 border-white/5" />
                <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-primary animate-spin" />
                <div className="absolute inset-2 rounded-full border-4 border-transparent border-t-primary/50 animate-spin [animation-duration:1.5s]" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <PlayCircle className="w-8 h-8 text-primary/60" />
                </div>
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={loadingMessageIndex}
                  initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }}
                  className="text-[#F5F5F5] font-bold text-base mb-1"
                >
                  {loadingMessages[loadingMessageIndex]}
                </motion.p>
              </AnimatePresence>
              <div className="flex items-center gap-2 text-[#A1A1AA] text-sm font-medium mt-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Connecting to {currentProvider.providerName}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {hasExhaustedAll && (
            <motion.div
              key="error"
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-gradient-to-br from-background to-card p-8 text-center"
            >
              <div className="w-24 h-24 bg-danger/10 rounded-full flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(239,68,68,0.2)] border border-danger/20">
                <WifiOff className="w-10 h-10 text-danger" />
              </div>
              <h3 className="text-2xl font-bold text-[#F5F5F5] mb-3">Stream Unavailable</h3>
              <p className="text-[#A1A1AA] font-medium text-sm max-w-sm mb-8 leading-relaxed">
                All servers timed out or failed to connect. The provider might be blocked or temporarily down. Try refreshing or use another title.
              </p>
              <div className="flex flex-wrap gap-4 items-center justify-center">
                {sortedProviders.map((p, idx) => (
                  <button
                    key={`retry-${p.providerId}`}
                    onClick={() => manualChangeProvider(idx)}
                    className="px-6 py-3 rounded-xl bg-surface border border-white/10 hover:border-white/20 hover:bg-white/5 text-[#F5F5F5] font-bold transition-all flex items-center gap-2 pointer-events-auto shadow-md"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Force Retry {p.providerName}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!hasExhaustedAll && currentProvider?.isDirect ? (
          <div className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ${isLoading ? "opacity-0" : "opacity-100"}`}>
            <HlsPlayer 
              src={currentProvider.strategies?.[strategyIndex]?.url || ""} 
              subtitles={currentProvider.subtitles}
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
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            title={`Streaming — ${currentProvider.providerName}`}
            onLoad={() => handleIframeLoad()}
            onError={() => attemptNextProvider("PROVIDER_OFFLINE")}
          />
        ) : null}

        <AnimatePresence>
          {showResumePrompt && (
            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
              className="absolute bottom-24 right-6 z-50 bg-surface/90 backdrop-blur-xl border border-white/20 p-5 rounded-2xl shadow-2xl max-w-sm pointer-events-auto"
            >
              <h4 className="text-white font-bold text-lg mb-1 flex items-center gap-2">
                <PlayCircle className="w-5 h-5 text-primary" />
                Continue Watching?
              </h4>
              <p className="text-silver/80 text-sm mb-4">
                You previously left off on Season {historySeason}, Episode {historyEpisode}.
              </p>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setShowResumePrompt(false)}
                  className="flex-1 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold transition-colors"
                >
                  Dismiss
                </button>
                <a 
                  href={`/movie/${tmdbId}?type=tv&season=${historySeason}&episode=${historyEpisode}`}
                  onClick={() => setShowResumePrompt(false)}
                  className="flex-1 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold transition-colors text-center"
                >
                  Resume
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {isClientLoaded && currentProvider && (
        <PlayerDebugPanel 
          tmdbId={tmdbId} 
          season={season} 
          episode={episode} 
          iframeKey={iframeKey} 
          providerIndex={providerIndex} 
          isClientLoaded={isClientLoaded} 
          iframeUrl={currentProvider.strategies?.[strategyIndex]?.url || ""}
        />
      )}

      {!isFullscreen && (
        <div className="flex flex-col gap-4 px-1 mt-2">
          {/* Below-Player Toolbar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-3 rounded-2xl bg-surface/50 border border-white/5">
              <div className="flex flex-wrap items-center justify-center gap-2 w-full sm:w-auto">
              {sortedProviders.map((provider, index) => (
                <button
                  key={provider.providerId}
                  onClick={() => manualChangeProvider(index)}
                  className={`px-4 py-2 rounded-xl text-sm font-bold transition-all border
                    ${providerIndex === index
                      ? "bg-primary text-[#F5F5F5] border-primary shadow-[0_0_15px_rgba(139,92,246,0.3)]"
                      : "bg-surface border-white/10 text-[#A1A1AA] hover:text-[#F5F5F5] hover:border-white/25 hover:bg-white/5"
                    }`}
                >
                  {provider.providerName}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-center gap-2 w-full sm:w-auto">
              <button onClick={() => manualChangeProvider(providerIndex)} className="p-2.5 rounded-xl bg-surface hover:bg-white/10 text-[#A1A1AA] hover:text-[#F5F5F5] transition-all border border-transparent hover:border-white/10" title="Refresh">
                <RefreshCw className="w-5 h-5" />
              </button>
              <button onClick={copyLink} className="p-2.5 rounded-xl bg-surface hover:bg-white/10 text-[#A1A1AA] hover:text-[#F5F5F5] transition-all border border-transparent hover:border-white/10" title="Copy Link">
                <LinkIcon className="w-5 h-5" />
              </button>
              <button className="p-2.5 rounded-xl bg-surface hover:bg-white/10 text-[#A1A1AA] hover:text-[#F5F5F5] transition-all border border-transparent hover:border-white/10" title="Share">
                <Share2 className="w-5 h-5" />
              </button>
              <div className="w-px h-6 bg-white/10 mx-1 hidden sm:block" />
              <button onClick={toggleTheater} className="px-4 py-2.5 rounded-xl bg-surface hover:bg-white/10 text-[#A1A1AA] hover:text-[#F5F5F5] transition-all hidden md:flex items-center gap-2 border border-transparent hover:border-white/10">
                {isTheater ? <X className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
                <span className="text-xs font-bold">{isTheater ? "Exit Theater" : "Theater"}</span>
              </button>
              <button onClick={toggleFullscreen} className="p-2.5 rounded-xl bg-primary hover:bg-primary-hover text-[#F5F5F5] transition-all shadow-[0_0_15px_rgba(139,92,246,0.3)] flex items-center gap-2">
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
"""

with open(r"c:\hager.move\src\components\player\SmartPlayer.tsx", "w", encoding="utf-8") as f:
    f.write(content)

print("SmartPlayer updated.")
