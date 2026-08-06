"use client";

import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import { ConsumetSubtitle } from "@/lib/consumet";
import { Loader2 } from "lucide-react";
import { logger } from "@/lib/logger";
import { FailureReason } from "@/lib/analyticsService";

interface HlsPlayerProps {
  src: string;
  subtitles?: ConsumetSubtitle[];
  onLoad?: () => void;
  onError?: (reason: FailureReason) => void;
  onPlaying?: () => void;
}

export default function HlsPlayer({ src, subtitles = [], onLoad, onError, onPlaying }: HlsPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isReady, setIsReady] = useState(false);
  const hlsRef = useRef<Hls | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    if (Hls.isSupported()) {
      const hls = new Hls({
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
      });
      hlsRef.current = hls;
      
      hls.loadSource(src);
      hls.attachMedia(video);
      
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsReady(true);
        if (onLoad) onLoad();
        // Auto-play is often blocked by browsers unless muted, but standard player behavior expects play attempt.
        video.play().catch(e => console.warn("Autoplay prevented:", e));
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          logger.error("HlsPlayer", `HLS Fatal Error: ${data.type}`, data);
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              // Check if it's a 404 or unrecoverable HTTP error
              if (data.response && data.response.code !== undefined && (data.response.code === 404 || data.response.code >= 500)) {
                logger.fatal("HlsPlayer", `Unrecoverable network error ${data.response.code}. Switching providers.`);
                hls.destroy();
                if (onError) onError("HTTP_404");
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
              if (onError) onError("INVALID_MANIFEST");
              break;
          }
        }
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Native HLS support (Safari)
      video.src = src;
      video.addEventListener("loadedmetadata", () => {
        setIsReady(true);
        if (onLoad) onLoad();
        video.play().catch(e => console.warn("Autoplay prevented:", e));
      });
      video.addEventListener("error", () => {
        if (onError) onError("HTTP_404");
      });
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
      }
    };
  }, [src, onLoad, onError]);

  return (
    <div className="relative w-full h-full bg-black">
      {!isReady && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      )}
      <video
        ref={videoRef}
        controls
        className="w-full h-full object-contain outline-none"
        crossOrigin="anonymous"
        onPlaying={onPlaying}
      >
        {subtitles.map((sub, idx) => (
          <track
            key={idx}
            kind="captions"
            src={sub.url}
            srcLang={sub.lang.substring(0, 2)}
            label={sub.lang}
            default={sub.lang.toLowerCase().includes("en")}
          />
        ))}
      </video>
    </div>
  );
}
