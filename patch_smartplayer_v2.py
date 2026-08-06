import re

file_path = r"c:\hager.move\src\components\player\SmartPlayer.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update state
old_state = """  const [sortedProviders, setSortedProviders] = useState<ResolvedStream[]>([]);
  const [isResolving, setIsResolving] = useState(true);

  useEffect(() => {
    let mounted = true;
    setIsResolving(true);
    
    resolveStreamingSources(tmdbId, type, season, episode).then(data => {
      if (!mounted) return;
      if (data && data.streams && data.streams.length > 0) {
        setSortedProviders(data.streams);
      } else {
        setSortedProviders([]);
        setHasExhaustedAll(true);
      }
      setIsResolving(false);
    }).catch(err => {
      console.error(err);
      if (mounted) {
        setSortedProviders([]);
        setHasExhaustedAll(true);
        setIsResolving(false);
      }
    });

    return () => { mounted = false; };
  }, [tmdbId, type, season, episode]);"""

new_state = """  const [sortedProviders, setSortedProviders] = useState<ResolvedStream[]>([]);
  const [currentProvider, setCurrentProvider] = useState<ResolvedStream | null>(null);
  const [isResolving, setIsResolving] = useState(true);

  useEffect(() => {
    let mounted = true;
    setIsResolving(true);
    
    resolveStreamingSources(tmdbId, type, season, episode).then(data => {
      if (!mounted) return;
      if (data && data.providers && data.providers.length > 0) {
        setSortedProviders(data.providers);
        setCurrentProvider(data.initialPlayback);
        
        // Find index if initialPlayback is an embed provider
        const idx = data.initialPlayback 
            ? data.providers.findIndex(p => p.providerId === data.initialPlayback!.providerId)
            : -1;
        
        setProviderIndex(idx !== -1 ? idx : -1);
      } else {
        setSortedProviders([]);
        setCurrentProvider(null);
        setHasExhaustedAll(true);
      }
      setIsResolving(false);
    }).catch(err => {
      console.error(err);
      if (mounted) {
        setSortedProviders([]);
        setCurrentProvider(null);
        setHasExhaustedAll(true);
        setIsResolving(false);
      }
    });

    return () => { mounted = false; };
  }, [tmdbId, type, season, episode]);"""

content = content.replace(old_state, new_state)

# 2. Update currentProvider derivations (remove the derived const)
content = re.sub(r"  const currentProvider = sortedProviders\[providerIndex\];\n", "", content)

# 3. Update nextProviderUrl logic
old_next_provider = """  const nextProvider = sortedProviders[providerIndex + 1];
  const nextProviderUrl = nextProvider ? nextProvider.url : null;"""
  
new_next_provider = """  const nextProvider = providerIndex !== -1 ? sortedProviders[providerIndex + 1] : sortedProviders[0];
  const nextProviderUrl = nextProvider ? nextProvider.url : null;"""

content = content.replace(old_next_provider, new_next_provider)

# 4. Update manualChangeProvider and attemptNextProvider
old_attempt = r"  const attemptNextProvider = useCallback\(\(isTimeout = false\) => \{[\s\S]*?\}, \[providerIndex, sortedProviders\.length, currentProvider, isOffline\]\);"

new_attempt = """  const attemptNextProvider = useCallback((isTimeout = false) => {
    if (isOffline) return;
    if (!currentProvider) return;
    
    providerHealthManager.recordFailure(currentProvider.providerId, Date.now() - loadStartRef.current, isTimeout);
    
    const nextIdx = providerIndex === -1 ? 0 : providerIndex + 1;
    
    if (nextIdx < sortedProviders.length) {
      setProviderIndex(nextIdx);
      setCurrentProvider(sortedProviders[nextIdx]);
      setIsLoading(true);
      setIframeKey(prev => prev + 1);
      loadStartRef.current = Date.now();
    } else {
      setHasExhaustedAll(true);
      setIsLoading(false);
    }
  }, [providerIndex, sortedProviders, currentProvider, isOffline]);"""

content = re.sub(old_attempt, new_attempt, content)

old_manual = r"  const manualChangeProvider = useCallback\(\(index: number\) => \{[\s\S]*?\}, \[currentProvider\]\);"

new_manual = """  const manualChangeProvider = useCallback((index: number) => {
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    if (stableWatchTimerRef.current) clearTimeout(stableWatchTimerRef.current);
    
    if (currentProvider) {
      providerHealthManager.recordManualSwitch(currentProvider.providerId);
    }
    
    setProviderIndex(index);
    setCurrentProvider(sortedProviders[index]);
    setHasExhaustedAll(false);
    setIsLoading(true);
    setIframeKey(prev => prev + 1);
    loadStartRef.current = Date.now();
  }, [currentProvider, sortedProviders]);"""

content = re.sub(old_manual, new_manual, content)

# 5. Fix Skip logic state dependency
old_skip = """  // Skip providers with null URLs (e.g. failed Consumet)
  useEffect(() => {
    if (currentProvider && currentProvider.url === null && !hasExhaustedAll && !isLoading) {
      attemptNextProvider(false);
    } else if (currentProvider && currentProvider.url === null && isLoading) {
      // If we land on it while loading, immediately skip
      attemptNextProvider(false);
    }
  }, [currentProvider, attemptNextProvider, hasExhaustedAll, isLoading]);"""

new_skip = """  // Skip offline or invalid providers
  useEffect(() => {
    if (currentProvider && (currentProvider.url === null || currentProvider.state === "OFFLINE") && !hasExhaustedAll && !isLoading) {
      attemptNextProvider(false);
    } else if (currentProvider && (currentProvider.url === null || currentProvider.state === "OFFLINE") && isLoading) {
      attemptNextProvider(false);
    }
  }, [currentProvider, attemptNextProvider, hasExhaustedAll, isLoading]);"""

content = content.replace(old_skip, new_skip)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Applied architectural patch to SmartPlayer.tsx")
