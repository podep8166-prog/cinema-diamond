"use client";

import { useState, useEffect } from "react";
import { providerHealthManager } from "@/lib/ProviderHealthManager";

interface PlayerDebugPanelProps {
  tmdbId: string;
  season?: number;
  episode?: number;
  iframeKey: number;
  providerIndex: number;
  isClientLoaded: boolean;
  iframeUrl: string | null;
}

export default function PlayerDebugPanel({ tmdbId, season, episode, iframeKey, providerIndex, isClientLoaded, iframeUrl }: PlayerDebugPanelProps) {
  const [show, setShow] = useState(false);
  const [stats, setStats] = useState<any[]>([]);

  useEffect(() => {
    // Debug panel initialization if needed
  }, []);

  if (process.env.NODE_ENV !== "development") return null;

  if (!show) {
    return (
      <button 
        onClick={() => setShow(true)} 
        className="fixed bottom-4 left-4 z-50 bg-black/80 text-white text-xs px-3 py-1.5 rounded-full border border-white/20 font-mono shadow-2xl backdrop-blur-md"
      >
        [DEBUG]
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 left-4 z-50 bg-black/90 text-white text-[11px] p-4 rounded-xl border border-primary/50 font-mono shadow-2xl backdrop-blur-md max-w-sm w-full">
      <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2">
        <span className="font-bold text-primary">PLAYER DEBUG PANEL</span>
        <button onClick={() => setShow(false)} className="text-white hover:text-danger">Close</button>
      </div>
      
      <div className="space-y-1 mb-4">
        <p><span className="text-silver">Hydration:</span> {isClientLoaded ? <span className="text-success">Client Loaded</span> : <span className="text-warning">Server Render (Skeleton)</span>}</p>
        <p><span className="text-silver">Provider Index:</span> {providerIndex}</p>
        <p><span className="text-silver">Iframe Key:</span> {iframeKey}</p>
        <p className="truncate"><span className="text-silver">Iframe URL:</span> {iframeUrl || "None"}</p>
      </div>

      <div className="space-y-2">
        <span className="font-bold text-primary">PROVIDER METRICS</span>
        <p className="text-silver/80">Metrics are now managed globally via backend Provider Intelligence V2.0.</p>
      </div>
    </div>
  );
}
