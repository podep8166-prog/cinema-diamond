"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { ChevronDown, SlidersHorizontal, Globe } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

const types = [
  { id: "all",   label: "all" },
  { id: "movie", label: "movies" },
  { id: "tv",    label: "tvShows" },
  { id: "anime", label: "anime" },
];

const genres = [
  { id: "all",   label: "allGenres",     name: "All Genres" },
  { id: "28",    label: "action",        name: "Action" },
  { id: "12",    label: "adventure",     name: "Adventure" },
  { id: "16",    label: "animation",     name: "Animation" },
  { id: "35",    label: "comedy",        name: "Comedy" },
  { id: "80",    label: "crime",         name: "Crime" },
  { id: "99",    label: "documentary",   name: "Documentary" },
  { id: "18",    label: "drama",         name: "Drama" },
  { id: "10751", label: "family",        name: "Family" },
  { id: "14",    label: "fantasy",       name: "Fantasy" },
  { id: "36",    label: "history",       name: "History" },
  { id: "27",    label: "horror",        name: "Horror" },
  { id: "10402", label: "music",         name: "Music" },
  { id: "9648",  label: "mystery",       name: "Mystery" },
  { id: "10749", label: "romance",       name: "Romance" },
  { id: "878",   label: "scienceFiction",name: "Science Fiction" },
  { id: "53",    label: "thriller",      name: "Thriller" },
  { id: "10752", label: "war",           name: "War" },
  { id: "37",    label: "western",       name: "Western" },
  { id: "10770", label: "tvMovie",       name: "TV Movie" },
  { id: "10765", label: "sciFiFantasy",  name: "Sci-Fi & Fantasy" },
  { id: "10764", label: "reality",       name: "Reality" },
  { id: "10763", label: "news",          name: "News" },
  { id: "10762", label: "kids",          name: "Kids" },
  { id: "10767", label: "talkShow",      name: "Talk Show" },
];

const regions = [
  { id: "all", label: "allRegions", name: "All Regions" },
  { id: "EG",  label: "egypt",      name: "Egypt" },
  { id: "SA",  label: "saudi",      name: "Saudi Arabia" },
  { id: "TR",  label: "turkey",     name: "Turkey" },
  { id: "KR",  label: "korea",      name: "Korea" },
  { id: "JP",  label: "japan",      name: "Japan" },
  { id: "ES",  label: "spain",      name: "Spain" },
  { id: "US",  label: "us",         name: "United States" },
  { id: "IN",  label: "india",      name: "India" },
  { id: "FR",  label: "france",     name: "France" },
  { id: "GB",  label: "uk",         name: "United Kingdom" },
  { id: "CN",  label: "china",      name: "China" },
  { id: "TH",  label: "thailand",   name: "Thailand" },
  { id: "anime", label: "anime",    name: "Anime" }, // Special logic can be applied to anime
  { id: "other", label: "other",    name: "Other" },
];

export default function FilterBar() {
  const { t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [activeDropdown, setActiveDropdown] = useState<"genre" | "region" | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentType   = searchParams.get("type")   || "all";
  const currentGenre  = searchParams.get("genre")  || "all";
  const currentRegion = searchParams.get("region") || "all";
  
  const activeGenre  = genres.find(g => g.id === currentGenre)   ?? genres[0];
  const activeRegion = regions.find(r => r.id === currentRegion) ?? regions[0];

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const push = (type: string, genre: string, region: string) => {
    const p = new URLSearchParams();
    if (type   !== "all") p.set("type", type);
    if (genre  !== "all") p.set("genre", genre);
    if (region !== "all") p.set("region", region);
    router.push(`/?${p.toString()}`, { scroll: false });
  };

  return (
    <div className="w-full bg-surface/60 backdrop-blur-xl border-y border-white/6 sticky top-16 z-30 shadow-lg pointer-events-none">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4 pointer-events-auto">

        {/* ── Left: Type pills ── */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {types.map((type) => (
            <button
              key={type.id}
              onClick={() => push(type.id, currentGenre, currentRegion)}
              className={`px-5 py-1.5 rounded-full text-sm font-bold whitespace-nowrap transition-all duration-200 border
                ${currentType === type.id
                  ? "bg-primary text-white border-primary shadow-[0_0_16px_rgba(139,92,246,0.45)]"
                  : "bg-black/30 text-silver border-white/8 hover:border-white/25 hover:bg-white/5 hover:text-white"
                }
              `}
            >
              {t(type.label) || type.label}
            </button>
          ))}
        </div>

        {/* ── Right: Dropdowns ── */}
        <div className="flex items-center gap-2 shrink-0" ref={dropdownRef}>
          
          {/* Genre Dropdown */}
          <div className="relative">
            <button
              onClick={() => setActiveDropdown(activeDropdown === "genre" ? null : "genre")}
              className={`flex items-center gap-2.5 px-4 py-1.5 rounded-xl border text-sm font-bold transition-all duration-200
                ${activeDropdown === "genre" || currentGenre !== "all"
                  ? "bg-white/12 border-white/30 text-white"
                  : "bg-black/30 border-white/8 text-silver hover:border-white/25 hover:text-white hover:bg-white/5"
                }
              `}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{currentGenre === "all" ? "Genre" : (t(activeGenre.label) || activeGenre.name)}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${activeDropdown === "genre" ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
              {activeDropdown === "genre" && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="absolute top-full right-0 mt-2 w-56 max-h-[400px] overflow-y-auto no-scrollbar
                             bg-card/96 backdrop-blur-2xl border border-white/12 rounded-2xl
                             shadow-[0_24px_60px_rgba(0,0,0,0.7)] p-2 z-50"
                >
                  {genres.map((genre) => (
                    <button
                      key={genre.id}
                      onClick={() => { push(currentType, genre.id, currentRegion); setActiveDropdown(null); }}
                      className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-colors
                        ${currentGenre === genre.id
                          ? "bg-primary text-white"
                          : "text-silver hover:bg-white/8 hover:text-white"
                        }
                      `}
                    >
                      {t(genre.label) || genre.name}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Region Dropdown */}
          <div className="relative">
            <button
              onClick={() => setActiveDropdown(activeDropdown === "region" ? null : "region")}
              className={`flex items-center gap-2.5 px-4 py-1.5 rounded-xl border text-sm font-bold transition-all duration-200
                ${activeDropdown === "region" || currentRegion !== "all"
                  ? "bg-white/12 border-white/30 text-white"
                  : "bg-black/30 border-white/8 text-silver hover:border-white/25 hover:text-white hover:bg-white/5"
                }
              `}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{currentRegion === "all" ? "Region" : (t(activeRegion.label) || activeRegion.name)}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${activeDropdown === "region" ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
              {activeDropdown === "region" && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="absolute top-full right-0 mt-2 w-48 max-h-[400px] overflow-y-auto no-scrollbar
                             bg-card/96 backdrop-blur-2xl border border-white/12 rounded-2xl
                             shadow-[0_24px_60px_rgba(0,0,0,0.7)] p-2 z-50"
                >
                  {regions.map((region) => (
                    <button
                      key={region.id}
                      onClick={() => { push(currentType, currentGenre, region.id); setActiveDropdown(null); }}
                      className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-colors
                        ${currentRegion === region.id
                          ? "bg-primary text-white"
                          : "text-silver hover:bg-white/8 hover:text-white"
                        }
                      `}
                    >
                      {t(region.label) || region.name}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>
      </div>
    </div>
  );
}
