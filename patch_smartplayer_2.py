import os
import re

player_path = r"c:\hager.move\src\components\player\SmartPlayer.tsx"
with open(player_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Remove the postMessage listener
message_listener = """  // Playback Verification via postMessage for Embeds
  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) {
        playbackVerifiedRef.current = true;
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);"""

if message_listener in content:
    content = content.replace(message_listener, "")
else:
    # Try regex if slight formatting difference
    content = re.sub(r"  // Playback Verification via postMessage for Embeds.*?\}, \[\]\);\n", "", content, flags=re.DOTALL)

# 2. Change 15000 to currentProvider.timeout || 8000
old_timer = """      // Wait 15 seconds for provider validation timeout
      stableWatchTimerRef.current = setTimeout(() => {
        if (!playbackVerifiedRef.current) {
            // Playback cannot be verified -> record FALSE_LOADING -> next strategy
            attemptNextProvider("FALSE_LOADING");
        } else {
            // Verified -> record success
            providerHealthManager.recordSuccess(currentProvider.providerId, Date.now() - loadStartRef.current, tmdbId, season, episode, currentProvider.strategies?.[strategyIndex]?.strategy);
            triggerHistorySave();
        }
      }, 15000);"""

new_timer = """      // Wait for provider validation timeout from config
      const validationTimeout = currentProvider.timeout || 8000;
      stableWatchTimerRef.current = setTimeout(() => {
        if (!playbackVerifiedRef.current) {
            // Playback cannot be verified -> record FALSE_LOADING -> next strategy
            attemptNextProvider("FALSE_LOADING");
        } else {
            // Verified -> record success
            providerHealthManager.recordSuccess(currentProvider.providerId, Date.now() - loadStartRef.current, tmdbId, season, episode, currentProvider.strategies?.[strategyIndex]?.strategy);
            triggerHistorySave();
        }
      }, validationTimeout);"""

content = content.replace(old_timer, new_timer)

with open(player_path, "w", encoding="utf-8") as f:
    f.write(content)

print("SmartPlayer patched successfully!")
