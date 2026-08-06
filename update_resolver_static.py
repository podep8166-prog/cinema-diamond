import re

file_path = r"c:\hager.move\src\lib\streamingResolver.ts"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace("url: string;", "url: string | null;")

# Update the loop
old_loop = """  for (const p of sortedProviders) {
    if (p.isDirect) {
      // Direct stream logic (Consumet)
      const consumetData = await fetchConsumetStream(tmdbId, type, season, episode);
      if (consumetData && consumetData.sources.length > 0) {
        const defaultSource = consumetData.sources.find(s => s.quality === "auto" || s.quality === "1080p") || consumetData.sources[0];
        streams.push({
          providerId: p.id,
          providerName: p.name,
          url: defaultSource.url,
          priority: p.priority,
          isDirect: true,
          directSources: consumetData.sources,
          subtitles: consumetData.subtitles
        });
      }
    } else {
      // Embed logic
      const url = type === "movie" && p.movieUrl 
        ? p.movieUrl(tmdbId) 
        : (p.tvUrl ? p.tvUrl(tmdbId, season || 1, episode || 1) : "");
        
      if (url) {
        streams.push({
          providerId: p.id,
          providerName: p.name,
          url,
          priority: p.priority
        });
      }
    }
  }"""

new_loop = """  for (const p of sortedProviders) {
    if (p.isDirect) {
      // Direct stream logic (Consumet)
      const consumetData = await fetchConsumetStream(tmdbId, type, season, episode);
      if (consumetData && consumetData.sources.length > 0) {
        const defaultSource = consumetData.sources.find(s => s.quality === "auto" || s.quality === "1080p") || consumetData.sources[0];
        streams.push({
          providerId: p.id,
          providerName: p.name,
          url: defaultSource.url,
          priority: p.priority,
          isDirect: true,
          directSources: consumetData.sources,
          subtitles: consumetData.subtitles
        });
      } else {
        // Failed consumet fetch, push with null URL to preserve static order
        streams.push({
          providerId: p.id,
          providerName: p.name,
          url: null,
          priority: p.priority,
          isDirect: true
        });
      }
    } else {
      // Embed logic
      const url = type === "movie" && p.movieUrl 
        ? p.movieUrl(tmdbId) 
        : (p.tvUrl ? p.tvUrl(tmdbId, season || 1, episode || 1) : null);
        
      streams.push({
        providerId: p.id,
        providerName: p.name,
        url: url || null,
        priority: p.priority
      });
    }
  }"""

content = content.replace(old_loop, new_loop)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated resolver to preserve static order with null URLs")
