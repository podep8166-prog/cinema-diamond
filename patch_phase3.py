import re

# 1. Update consumet.ts
consumet_path = r"c:\hager.move\src\lib\consumet.ts"

consumet_content = """import { logger } from './logger';

export interface ConsumetSource {
  url: string;
  quality: string;
  isM3U8: boolean;
}

export interface ConsumetSubtitle {
  url: string;
  lang: string;
}

export interface ConsumetStreamResult {
  sources: ConsumetSource[];
  subtitles: ConsumetSubtitle[];
}

export class ConsumetBackend {
  constructor(public url: string, public name: string) {}
}

const backends: ConsumetBackend[] = [
  new ConsumetBackend(process.env.CONSUMET_API_URL || "https://consumet-api-clone.vercel.app", "Primary"),
  new ConsumetBackend(process.env.CONSUMET_API_URL_BACKUP || "https://api.consumet.org", "Backup"),
];

async function validateStream(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch (e) {
    return false;
  }
}

export async function fetchConsumetStream(tmdbId: string, type: "movie" | "tv" | "anime", season?: number, episode?: number): Promise<ConsumetStreamResult | null> {
  for (const backend of backends) {
    try {
      const metaType = type === "anime" ? "tv" : type;
      logger.info("Consumet", `Trying backend: ${backend.name} for ${tmdbId}`);
      
      const infoRes = await fetch(`${backend.url}/meta/tmdb/info/${tmdbId}?type=${metaType}`, { next: { revalidate: 3600 } });
      if (!infoRes.ok) continue;
      
      const info = await infoRes.json();
      if (!info || !info.id) continue;

      let targetEpisodeId = info.episodeId || info.id;
      
      if (metaType === "tv" && info.episodes && info.episodes.length > 0) {
        const ep = info.episodes.find((e: any) => e.season === season && e.number === episode);
        if (ep) {
          targetEpisodeId = ep.id;
        } else {
          logger.warn("Consumet", `Episode ${season}x${episode} not found on backend ${backend.name}`);
          continue;
        }
      }

      const watchRes = await fetch(`${backend.url}/meta/tmdb/watch/${targetEpisodeId}?id=${info.id}`, { next: { revalidate: 3600 } });
      if (!watchRes.ok) continue;

      const watchData = await watchRes.json();
      
      if (watchData && watchData.sources && watchData.sources.length > 0) {
        const defaultSource = watchData.sources.find((s: any) => s.quality === "auto" || s.quality === "1080p") || watchData.sources[0];
        
        const isValid = await validateStream(defaultSource.url);
        logger.info("Consumet", `Manifest validation result for ${backend.name}: ${isValid}`);
        
        if (isValid) {
          logger.info("Consumet", `Direct stream detected and validated via ${backend.name}`);
          return {
            sources: watchData.sources,
            subtitles: watchData.subtitles || []
          };
        }
      }
    } catch (error: any) {
      logger.error("Consumet", `Backend ${backend.name} failed with error`, error.message);
      continue;
    }
  }
  
  logger.warn("Consumet", `All backends failed or stream unavailable, falling back to embeds.`);
  return null;
}
"""

with open(consumet_path, "w", encoding="utf-8") as f:
    f.write(consumet_content)


# 2. Update HlsPlayer.tsx
hls_path = r"c:\hager.move\src\components\player\HlsPlayer.tsx"
with open(hls_path, "r", encoding="utf-8") as f:
    hls_content = f.read()

hls_content = hls_content.replace(
    'import { Loader2 } from "lucide-react";',
    'import { Loader2 } from "lucide-react";\nimport { logger } from "@/lib/logger";'
)

old_error_handler = """      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          console.error("HLS Fatal Error:", data);
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              hls.destroy();
              if (onError) onError();
              break;
          }
        }
      });"""

new_error_handler = """      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          logger.error("HlsPlayer", `HLS Fatal Error: ${data.type}`, data);
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              // Check if it's a 404 or unrecoverable HTTP error
              if (data.response && (data.response.code === 404 || data.response.code >= 500)) {
                logger.fatal("HlsPlayer", `Unrecoverable network error ${data.response.code}. Switching providers.`);
                hls.destroy();
                if (onError) onError();
              } else {
                logger.warn("HlsPlayer", "Recoverable network error. Attempting recovery...");
                hls.startLoad();
              }
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              logger.warn("HlsPlayer", "Media error detected. Attempting recovery...");
              hls.recoverMediaError();
              break;
            default:
              logger.fatal("HlsPlayer", `Unrecoverable error ${data.type}. Switching providers.`);
              hls.destroy();
              if (onError) onError();
              break;
          }
        }
      });"""

hls_content = hls_content.replace(old_error_handler, new_error_handler)

with open(hls_path, "w", encoding="utf-8") as f:
    f.write(hls_content)

print("Patch applied successfully")
