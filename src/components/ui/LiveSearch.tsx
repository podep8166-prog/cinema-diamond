"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search, Film, Tv, Star, X, History } from "lucide-react";
import { searchMulti, Movie, IMAGE_BASE_URL_W500 } from "@/lib/tmdb";
import { useLanguage } from "@/components/providers/LanguageProvider";

let debounceTimer: ReturnType<typeof setTimeout>;

export default function LiveSearch() {
  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [results, setResults] = useState<Movie[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { t } = useLanguage();

  useEffect(() => {
    const stored = localStorage.getItem("recentSearches");
    if (stored) {
      try {
        setRecentSearches(JSON.parse(stored));
      } catch (e) {}
    }
  }, []);

  const addRecentSearch = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const updated = [trimmed, ...recentSearches.filter(s => s !== trimmed)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem("recentSearches", JSON.stringify(updated));
  };

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const fetchResults = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setIsLoading(false);
      setSelectedIndex(-1);
      return;
    }
    setIsLoading(true);
    try {
      const data = await searchMulti(q);
      setResults(data.slice(0, 7));
      setSelectedIndex(-1);
    } catch {
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => fetchResults(val), 450);
  };

  const clearSearch = useCallback(() => {
    setQuery("");
    setResults([]);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setIsFocused(false);
      inputRef.current?.blur();
      return;
    }

    const maxIndex = query ? results.length - 1 : recentSearches.length - 1;
    if (maxIndex < 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex(prev => (prev < maxIndex ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : maxIndex));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (query && selectedIndex >= 0 && results[selectedIndex]) {
        addRecentSearch(query);
        const result = results[selectedIndex];
        const isTV = result.media_type === "tv" || !!result.name;
        router.push(`/movie/${result.id}?type=${isTV ? "tv" : "movie"}`);
        setIsFocused(false);
      } else if (!query && selectedIndex >= 0 && recentSearches[selectedIndex]) {
        const val = recentSearches[selectedIndex];
        setQuery(val);
        fetchResults(val);
      } else if (query) {
        addRecentSearch(query);
        // If we had a full search page, we'd navigate there. For now, go to the first result if available.
        if (results.length > 0) {
          const result = results[0];
          const isTV = result.media_type === "tv" || !!result.name;
          router.push(`/movie/${result.id}?type=${isTV ? "tv" : "movie"}`);
          setIsFocused(false);
        }
      }
    }
  };

  const showDropdown = isFocused;

  return (
    <div ref={containerRef} className="relative z-50">
      <div
        className={`relative flex items-center bg-surface border transition-all duration-300 overflow-hidden
          ${isFocused
            ? "w-64 sm:w-80 rounded-2xl border-primary/40 shadow-[0_8px_30px_rgba(139,92,246,0.15)]"
            : "w-10 h-10 sm:w-52 rounded-full border-white/8 hover:border-white/20"
          }`}
      >
        <button
          className="w-10 h-10 flex shrink-0 items-center justify-center text-silver hover:text-text transition-colors"
          onClick={() => { setIsFocused(true); setTimeout(() => inputRef.current?.focus(), 50); }}
          aria-label="Search"
        >
          <Search className={`w-[18px] h-[18px] ${isFocused ? "text-primary" : ""}`} />
        </button>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          placeholder={t("searchPlaceholder")}
          className="flex-1 bg-transparent border-none outline-none text-text text-[13px] font-medium placeholder:text-silver/40 h-10 min-w-0"
          aria-label="Search"
        />

        {query && (
          <button onClick={clearSearch} className="pr-3 text-silver/60 hover:text-text transition-colors shrink-0" aria-label="Clear">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div className="absolute top-12 right-0 w-72 sm:w-80 md:w-96 bg-card/98 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.6)] overflow-hidden">
          {isLoading ? (
            <div className="p-6 flex items-center justify-center gap-3">
              <div className="w-5 h-5 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
              <span className="text-silver text-sm">Searching...</span>
            </div>
          ) : query ? (
            results.length > 0 ? (
              <div className="py-2">
                <div className="px-4 py-2 border-b border-white/5">
                  <span className="text-[11px] font-bold text-silver/60 uppercase tracking-wider">Results</span>
                </div>
                <div className="max-h-[400px] overflow-y-auto no-scrollbar">
                  {results.map((movie, idx) => {
                    const title = movie.title || movie.name || "Unknown";
                    const year = (movie.release_date || movie.first_air_date || "").split("-")[0];
                    const isTV = movie.media_type === "tv" || !!movie.name;
                    return (
                      <Link
                        key={movie.id}
                        href={`/movie/${movie.id}?type=${isTV ? "tv" : "movie"}`}
                        onClick={() => { addRecentSearch(query); setIsFocused(false); }}
                        className={`flex items-center gap-3 px-3 py-2.5 transition-colors group
                          ${selectedIndex === idx ? "bg-white/10" : "hover:bg-white/5"}
                        `}
                      >
                        <div className="relative w-10 h-14 rounded-md overflow-hidden shrink-0 bg-surface">
                          {movie.poster_path ? (
                            <Image
                              src={`${IMAGE_BASE_URL_W500}${movie.poster_path}`}
                              alt={title}
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Film className="w-4 h-4 text-silver/30" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`font-bold text-[13px] line-clamp-1 transition-colors ${selectedIndex === idx ? "text-primary" : "text-text group-hover:text-primary"}`}>{title}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-silver/60 text-[11px]">{year || "N/A"}</span>
                            {movie.vote_average > 0 && (
                              <>
                                <span className="w-1 h-1 bg-white/20 rounded-full" />
                                <Star className="w-2.5 h-2.5 text-yellow-500 fill-yellow-500" />
                                <span className="text-silver/60 text-[11px]">{movie.vote_average.toFixed(1)}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="shrink-0">
                          {isTV ? <Tv className="w-3.5 h-3.5 text-silver/40" /> : <Film className="w-3.5 h-3.5 text-silver/40" />}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-6 text-center">
                <Search className="w-8 h-8 text-silver/20 mx-auto mb-2" />
                <p className="text-text font-bold text-sm">{t("noResults")}</p>
                <p className="text-silver/60 text-xs mt-1">{t("tryDifferentTitle")}</p>
              </div>
            )
          ) : (
            recentSearches.length > 0 && (
              <div className="py-2">
                <div className="px-4 py-2 flex items-center justify-between border-b border-white/5">
                  <span className="text-[11px] font-bold text-silver/60 uppercase tracking-wider">Recent Searches</span>
                  <button 
                    onClick={() => { setRecentSearches([]); localStorage.removeItem("recentSearches"); }}
                    className="text-[10px] font-bold text-primary hover:text-primary-hover uppercase tracking-wider"
                  >
                    Clear
                  </button>
                </div>
                <div>
                  {recentSearches.map((s, idx) => (
                    <button
                      key={s}
                      onClick={() => { setQuery(s); fetchResults(s); inputRef.current?.focus(); }}
                      className={`w-full flex items-center gap-3 px-4 py-3 transition-colors text-left
                        ${selectedIndex === idx ? "bg-white/10" : "hover:bg-white/5"}
                      `}
                    >
                      <History className="w-4 h-4 text-silver/50 shrink-0" />
                      <span className="text-sm font-medium text-silver hover:text-text truncate">{s}</span>
                    </button>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
