import re

file_path = r"c:\hager.move\src\components\player\SmartPlayer.tsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update attemptNextProvider to use getNextCandidate
old_attempt = """    const nextIdx = providerIndex === -1 ? 0 : providerIndex + 1;
    
    if (nextIdx < sortedProviders.length) {"""

new_attempt = """    const nextIdx = providerHealthManager.getNextCandidate(sortedProviders.length, providerIndex);
    
    if (nextIdx !== -1) {"""

content = content.replace(old_attempt, new_attempt)

# 2. Update fallbackTimer to use currentProvider.timeout
old_timeout = """  useEffect(() => {
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    if (isLoading && !hasExhaustedAll && !isOffline) {
      fallbackTimerRef.current = setTimeout(() => {
        attemptNextProvider(true);
      }, 8000);
    }
    return () => {
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    };
  }, [isLoading, hasExhaustedAll, isOffline, attemptNextProvider]);"""

new_timeout = """  useEffect(() => {
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    if (isLoading && !hasExhaustedAll && !isOffline && currentProvider) {
      // Phase 5 Preparation: Read timeout from Provider Registry, fallback to 8000
      const timeoutMs = currentProvider.timeout || 8000;
      fallbackTimerRef.current = setTimeout(() => {
        attemptNextProvider(true);
      }, timeoutMs);
    }
    return () => {
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    };
  }, [isLoading, hasExhaustedAll, isOffline, attemptNextProvider, currentProvider]);"""

content = content.replace(old_timeout, new_timeout)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated SmartPlayer.tsx for dynamic timeouts and getNextCandidate")
