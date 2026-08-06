"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import MovieCard from "@/components/ui/MovieCard";
import { Movie, fetchFiltered, fetchTrendingMovies, fetchTrendingTV, fetchTopRatedMovies, fetchActionMovies, fetchJapaneseAnime, fetchEgyptianMovies, fetchTurkishSeries, fetchAsianDrama } from "@/lib/tmdb";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface InfiniteMovieGridProps {
  initialMovies: Movie[];
  type?: "movie" | "tv" | "all" | "anime";
  genre?: string;
  region?: string;
  categorySlug?: string;
}

const fetchByCategory = async (slug: string, page: number, lang: string) => {
  switch (slug) {
    case "trending-movies": return fetchTrendingMovies(lang, page);
    case "trending-tv": return fetchTrendingTV(lang, page);
    case "top-rated-movies": return fetchTopRatedMovies(lang, page);
    case "action-movies": return fetchActionMovies(lang, page);
    case "anime": return fetchJapaneseAnime(lang, page);
    case "egyptian-movies": return fetchEgyptianMovies(lang, page);
    case "turkish-series": return fetchTurkishSeries(lang, page);
    case "korean-drama": return fetchAsianDrama(lang, page);
    default: return [];
  }
};

export default function InfiniteMovieGrid({ initialMovies, type = "all", genre = "all", region = "all", categorySlug }: InfiniteMovieGridProps) {
  const [movies, setMovies] = useState<Movie[]>(initialMovies);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const { lang, t } = useLanguage();
  const observerTarget = useRef<HTMLDivElement>(null);

  // Reset when filters change
  useEffect(() => {
    setMovies(initialMovies);
    setPage(1);
    setHasMore(true);
  }, [initialMovies, type, genre, region, categorySlug]);

  const loadMore = useCallback(async () => {
    if (isLoading || !hasMore) return;
    setIsLoading(true);
    
    try {
      const nextPage = page + 1;
      let newMovies: Movie[] = [];
      if (categorySlug) {
        newMovies = await fetchByCategory(categorySlug, nextPage, lang);
      } else {
        newMovies = await fetchFiltered(type as any, genre, region, nextPage, lang);
      }
      
      if (newMovies.length === 0) {
        setHasMore(false);
      } else {
        // Filter out duplicates that might occur due to pagination shifts
        setMovies(prev => {
          const existingIds = new Set(prev.map(m => m.id));
          const uniqueNew = newMovies.filter(m => !existingIds.has(m.id));
          return [...prev, ...uniqueNew];
        });
        setPage(nextPage);
      }
    } catch (error) {
      console.error("Error loading more movies:", error);
    } finally {
      setIsLoading(false);
    }
  }, [page, isLoading, hasMore, type, genre, region, categorySlug, lang]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { threshold: 0.1, rootMargin: "200px" } // Load before reaching the very bottom
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [loadMore]);

  if (!movies || movies.length === 0) {
    return (
      <div className="w-full flex flex-col items-center justify-center py-20 opacity-50">
        <h3 className="text-xl font-bold text-white mb-2">{t("noResults")}</h3>
        <p className="text-sm text-silver">{t("tryDifferentTitle")}</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pb-24">
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2 sm:gap-4 md:gap-5">
        {movies.map((movie) => (
          <div key={movie.id} className="w-full h-full">
            <MovieCard movie={movie} />
          </div>
        ))}
      </div>

      {/* Loading Indicator & Intersection Target */}
      <div 
        ref={observerTarget} 
        className="w-full h-24 flex items-center justify-center mt-10"
      >
        {isLoading && (
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
            <span className="text-silver/60 text-sm font-bold uppercase tracking-widest">Loading...</span>
          </div>
        )}
        {!isLoading && !hasMore && (
          <span className="text-silver/40 text-xs font-bold uppercase tracking-widest">End of results</span>
        )}
      </div>
    </div>
  );
}
