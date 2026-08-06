import re

file_path = r"c:\hager.move\src\components\player\SmartPlayer.tsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update attemptNextProvider signature
old_attempt = """  const attemptNextProvider = useCallback((isTimeout = false) => {
    if (isOffline) return;
    if (!currentProvider) return;
    
    providerHealthManager.recordFailure(currentProvider.providerId, Date.now() - loadStartRef.current, isTimeout);
    
    const nextIdx = providerHealthManager.getNextCandidate(sortedProviders.length, providerIndex);"""

new_attempt = """  const attemptNextProvider = useCallback((reason: string) => {
    if (isOffline) return;
    if (!currentProvider) return;
    
    // Log failure and record in HealthManager
    providerHealthManager.recordFailure(currentProvider.providerId, Date.now() - loadStartRef.current, reason);
    
    const nextIdx = providerHealthManager.getNextCandidate(sortedProviders, providerIndex);"""

content = content.replace(old_attempt, new_attempt)

# 2. Update initial effect to initialize session
old_init = """    resolveStreamingSources(tmdbId, type, season, episode).then(data => {
      if (!mounted) return;
      if (data && data.providers && data.providers.length > 0) {"""

new_init = """    // Phase 5: Initialize session protection
    providerHealthManager.initSession(tmdbId, season, episode);
    
    resolveStreamingSources(tmdbId, type, season, episode).then(data => {
      if (!mounted) return;
      if (data && data.providers && data.providers.length > 0) {"""

content = content.replace(old_init, new_init)

# 3. Update setCurrentProvider to record attempt
old_setCurrent = """      if (data && data.providers && data.providers.length > 0) {
        setSortedProviders(data.providers);
        setCurrentProvider(data.initialPlayback);
        
        // Find index if initialPlayback is an embed provider
        const idx = data.initialPlayback 
            ? data.providers.findIndex(p => p.providerId === data.initialPlayback!.providerId)
            : -1;
        
        setProviderIndex(idx !== -1 ? idx : -1);
        if (data.initialPlayback) {
          providerHealthManager.recordAttempt(data.initialPlayback.providerId);
        }
      }"""

# Actually, I should insert it after setProviderIndex safely using Regex.
old_setCurrent_block = r"        setProviderIndex\(idx !== -1 \? idx : -1\);\n      \} else \{"
new_setCurrent_block = """        setProviderIndex(idx !== -1 ? idx : -1);
        
        if (data.initialPlayback) {
          providerHealthManager.recordAttempt(data.initialPlayback.providerId);
        }
      } else {"""
content = re.sub(old_setCurrent_block, new_setCurrent_block, content)

# 4. Update manualChangeProvider to record attempt
old_manual = """    setProviderIndex(index);
    setCurrentProvider(sortedProviders[index]);
    setHasExhaustedAll(false);
    setIsLoading(true);"""

new_manual = """    setProviderIndex(index);
    setCurrentProvider(sortedProviders[index]);
    providerHealthManager.recordAttempt(sortedProviders[index].providerId);
    setHasExhaustedAll(false);
    setIsLoading(true);"""
content = content.replace(old_manual, new_manual)

# 5. Update attemptNextProvider inside to record attempt
old_attempt_inner = """    if (nextIdx !== -1) {
      setProviderIndex(nextIdx);
      setCurrentProvider(sortedProviders[nextIdx]);
      setIsLoading(true);"""

new_attempt_inner = """    if (nextIdx !== -1) {
      setProviderIndex(nextIdx);
      setCurrentProvider(sortedProviders[nextIdx]);
      providerHealthManager.recordAttempt(sortedProviders[nextIdx].providerId);
      setIsLoading(true);"""
content = content.replace(old_attempt_inner, new_attempt_inner)

# 6. Update all callers of attemptNextProvider
content = content.replace("attemptNextProvider(false)", 'attemptNextProvider("URL_NULL_OR_OFFLINE")')
content = content.replace("attemptNextProvider(true)", 'attemptNextProvider("TIMEOUT")')
content = content.replace('onError={() => attemptNextProvider(false)}', 'onError={() => attemptNextProvider("IFRAME_ERROR")}')

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated SmartPlayer.tsx for Phase 5 Session Protection")
