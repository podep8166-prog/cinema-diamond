"use client";

import { useState } from "react";
import SmartPlayer from "@/components/player/SmartPlayer";
import TVSeasonBrowser from "@/components/ui/TVSeasonBrowser";

interface TVPlayerWithBrowserProps {
  tvId: string;
  seasons: any[];
  title?: string;
  poster?: string;
  backdrop?: string;
  year?: number | string;
  runtime?: number;
}

export default function TVPlayerWithBrowser({ tvId, seasons, title, poster, backdrop, year, runtime }: TVPlayerWithBrowserProps) {
  const [activeSeason, setActiveSeason] = useState(1);
  const [activeEpisode, setActiveEpisode] = useState(1);

  const handleEpisodeSelect = (season: number, episode: number) => {
    setActiveSeason(season);
    setActiveEpisode(episode);
  };

  return (
    <div className="flex flex-col gap-12">
      {/* Player */}
      <section id="player" className="py-10 px-6 lg:px-12 max-w-[1400px] mx-auto w-full">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-7 bg-primary rounded-full shadow-[0_0_12px_rgba(139,92,246,0.6)]" />
            <h2 className="text-[22px] font-bold text-text">Streaming Server</h2>
          </div>
        </div>

        <div className="relative w-full max-w-[1100px] mx-auto">
          <div className="absolute -inset-6 bg-primary/10 blur-[80px] rounded-full opacity-30 pointer-events-none" />
          <div className="relative z-10">
            <SmartPlayer 
              tmdbId={tvId} 
              type="tv" 
              season={activeSeason} 
              episode={activeEpisode} 
              title={title}
              poster={poster}
              backdrop={backdrop}
              year={year}
              runtime={runtime}
            />
          </div>
        </div>
      </section>

      {/* Episode Browser */}
      <section className="px-6 lg:px-12 max-w-[1400px] mx-auto w-full pb-10">
        <TVSeasonBrowser
          tvId={tvId}
          seasons={seasons}
          onEpisodeSelect={handleEpisodeSelect}
        />
      </section>
    </div>
  );
}
