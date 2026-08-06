"use client";

import { useState, useEffect, useRef } from "react";
import { fetchTVSeason, IMAGE_BASE_URL_W500 } from "@/lib/tmdb";
import { ChevronDown, PlayCircle, Calendar, Clock } from "lucide-react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";

interface Season {
  id: number;
  name: string;
  season_number: number;
  episode_count: number;
  air_date: string;
}

interface TVSeasonBrowserProps {
  tvId: string | number;
  seasons: Season[];
  lang?: string;
  onEpisodeSelect: (season: number, episode: number) => void;
}

export default function TVSeasonBrowser({ tvId, seasons, lang = "en-US", onEpisodeSelect }: TVSeasonBrowserProps) {
  // Filter out season 0 (usually specials) unless it's the only one
  const validSeasons = seasons.filter(s => s.season_number > 0 || seasons.length === 1);
  const [activeSeason, setActiveSeason] = useState<number>(validSeasons[0]?.season_number || 1);
  const [episodes, setEpisodes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const activeSeasonData = validSeasons.find(s => s.season_number === activeSeason);

  useEffect(() => {
    let mounted = true;
    const loadSeason = async () => {
      setIsLoading(true);
      const data = await fetchTVSeason(tvId, activeSeason, lang);
      if (mounted && data?.episodes) {
        setEpisodes(data.episodes);
      }
      if (mounted) setIsLoading(false);
    };
    loadSeason();
    return () => { mounted = false; };
  }, [tvId, activeSeason, lang]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <h3 className="text-2xl font-bold text-text">Episodes</h3>
        
        {/* Season Selector */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="flex items-center justify-between gap-3 px-5 py-2.5 bg-surface/80 hover:bg-white/5 border border-white/10 hover:border-white/20 rounded-xl transition-all min-w-[200px]"
          >
            <span className="font-bold text-sm">{activeSeasonData?.name || `Season ${activeSeason}`}</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
          </button>

          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute top-full right-0 lg:left-0 mt-2 w-full min-w-[200px] max-h-64 overflow-y-auto no-scrollbar bg-card border border-white/10 rounded-xl shadow-xl z-50 p-2"
              >
                {validSeasons.map((season) => (
                  <button
                    key={season.id}
                    onClick={() => {
                      setActiveSeason(season.season_number);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium transition-colors
                      ${activeSeason === season.season_number ? "bg-primary text-white" : "text-silver hover:bg-white/10"}
                    `}
                  >
                    {season.name}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Episodes Grid */}
      <div className="relative min-h-[300px]">
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {episodes.map((ep, index) => (
              <button
                key={ep.id}
                onClick={() => {
                  onEpisodeSelect(activeSeason, ep.episode_number);
                  // Scroll to player
                  document.getElementById("player")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="group flex gap-4 bg-surface/50 hover:bg-surface border border-white/5 hover:border-white/15 p-3 rounded-2xl transition-all text-left relative overflow-hidden"
              >
                <div className="relative w-32 md:w-40 aspect-video rounded-xl overflow-hidden shrink-0 bg-black/50 border border-white/5">
                  {ep.still_path ? (
                    <Image
                      src={`${IMAGE_BASE_URL_W500}${ep.still_path}`}
                      alt={ep.name}
                      fill
                      className="object-cover group-hover:scale-105 group-hover:brightness-75 transition-all duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-silver/30 text-xs">No Image</div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <PlayCircle className="w-8 h-8 text-white shadow-lg drop-shadow-[0_0_10px_rgba(0,0,0,0.8)]" />
                  </div>
                </div>

                <div className="flex-1 min-w-0 py-1">
                  <h4 className="text-text font-bold text-sm line-clamp-1 group-hover:text-primary transition-colors">
                    {ep.episode_number}. {ep.name}
                  </h4>
                  <div className="flex items-center gap-3 mt-1.5 text-silver/60 text-[10px] font-medium">
                    {ep.air_date && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(ep.air_date).toLocaleDateString()}
                      </span>
                    )}
                    {ep.runtime > 0 && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {ep.runtime}m
                      </span>
                    )}
                  </div>
                  <p className="text-silver/70 text-xs mt-2 line-clamp-2 leading-relaxed">
                    {ep.overview || "No description available."}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
