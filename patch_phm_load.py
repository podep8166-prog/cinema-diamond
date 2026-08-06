import os

path = r"c:\hager.move\src\lib\ProviderHealthManager.ts"

with open(path, "r", encoding="utf-8") as f:
    content = f.read()

# Make sure all fields exist when getting stats or loading
old_load = """      const savedStats = localStorage.getItem(this.STATS_KEY);
      if (savedStats) this.stats = JSON.parse(savedStats);"""
new_load = """      const savedStats = localStorage.getItem(this.STATS_KEY);
      if (savedStats) {
        const parsed = JSON.parse(savedStats);
        for (const [id, stat] of Object.entries(parsed)) {
          this.stats[id] = {
            id: (stat as any).id || id,
            successCount: (stat as any).successCount || 0,
            failureCount: (stat as any).failureCount || 0,
            timeoutCount: (stat as any).timeoutCount || 0,
            offlineCount: (stat as any).offlineCount || 0,
            wrongEpisodeCount: (stat as any).wrongEpisodeCount || 0,
            subtitleFailures: (stat as any).subtitleFailures || 0,
            adsReports: (stat as any).adsReports || 0,
            manualSwitchCount: (stat as any).manualSwitchCount || 0,
            totalLoadTimeMs: (stat as any).totalLoadTimeMs || 0,
            lastSuccess: (stat as any).lastSuccess || null,
            lastFailure: (stat as any).lastFailure || null,
          };
        }
      }"""
content = content.replace(old_load, new_load)

with open(path, "w", encoding="utf-8") as f:
    f.write(content)
print("Patched PHM load function")
