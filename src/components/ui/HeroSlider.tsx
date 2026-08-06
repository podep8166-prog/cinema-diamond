"use client";

import { useState, useEffect, useCallback, memo } from "react";
import { Movie, IMAGE_BASE_URL_ORIGINAL } from "@/lib/tmdb";
import { Play, Star } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface HeroSliderProps {
  movies: Movie[];
}

export default memo(function HeroSlider({ movies }: HeroSliderProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const count = Math.min(movies.length, 5);
  const { t } = useLanguage();

  // Use count as dep, not movies array reference — prevents re-firing when array identity changes
  useEffect(() => {
    if (count === 0) return;
    const timer = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % count);
    }, 8000);
    return () => clearInterval(timer);
  }, [count]);

  const goTo = useCallback((idx: number) => setCurrentIndex(idx), []);

  if (!movies || movies.length === 0) return null;

  const movie = movies[currentIndex];
  const title = movie.title || movie.name || "Cinema Diamond";
  const bgImage = movie.backdrop_path ? `${IMAGE_BASE_URL_ORIGINAL}${movie.backdrop_path}` : "";
  const year = (movie.release_date || movie.first_air_date || "").split("-")[0];
  const isTV = movie.media_type === "tv" || (!movie.title && !!movie.name);
  const rating = movie.vote_average?.toFixed(1);

  return (
    <section className="relative w-full h-[55vh] md:h-[82vh] min-h-[380px] md:min-h-[560px] overflow-hidden bg-background shrink-0">
      {/* Backdrop — CSS transition instead of framer-motion to avoid layout paint */}
      {bgImage && (
        <div
          key={bgImage}
          className="absolute inset-0 bg-cover bg-center animate-fade-in pointer-events-none"
          style={{ backgroundImage: `url(${bgImage})` }}
        />
      )}

      {/* Layered overlays */}
      <div className="absolute inset-0 bg-black/30 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-background via-background/65 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-32 md:h-64 bg-gradient-to-t from-background to-transparent pointer-events-none" />

      {/* Content */}
      <div className="relative z-10 max-w-[1400px] mx-auto px-3 sm:px-4 md:px-6 lg:px-10 h-full flex items-end md:items-center pb-12 md:pb-0">
        <div className="max-w-2xl pt-10 md:pt-20">
          {/* Badges */}
          <div className="flex flex-wrap items-center gap-1.5 md:gap-3 mb-2 md:mb-5">
            <div className="inline-flex items-center gap-1.5 px-1.5 md:px-3 py-1 md:py-1.5 rounded-md md:rounded-lg bg-black/50 backdrop-blur-sm border border-white/10">
              <span className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-white text-[9px] md:text-[11px] font-bold tracking-widest uppercase">{t("trendingNow")}</span>
            </div>
            {year && <span className="text-silver/80 font-bold text-[10px] md:text-sm">{year}</span>}
            {rating && (
              <div className="flex items-center gap-1 md:gap-1.5 bg-black/40 px-1.5 md:px-2 py-0.5 md:py-1 rounded-md border border-white/10">
                <Star className="w-2.5 h-2.5 md:w-3.5 md:h-3.5 text-yellow-500 fill-yellow-500" />
                <span className="text-white font-bold text-[10px] md:text-sm">{rating}</span>
              </div>
            )}
            <span className="px-1.5 md:px-2 py-0.5 border border-white/20 rounded text-[8px] md:text-[10px] font-bold text-silver uppercase">{isTV ? t("series") : t("movie")}</span>
          </div>

          {/* Title */}
          <h1 className="text-[clamp(20px,6vw,48px)] md:text-7xl font-black text-white tracking-tighter mb-2 md:mb-5 leading-[1.1]"
              style={{ textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>
            {title}
          </h1>

          {/* Overview */}
          {movie.overview && (
            <p className="text-[clamp(11px,3vw,14px)] sm:text-base md:text-lg text-silver/90 mb-3 md:mb-8 leading-relaxed line-clamp-2 md:line-clamp-3 max-w-[95%] md:max-w-xl font-medium">
              {movie.overview}
            </p>
          )}

          {/* CTA */}
          <div className="flex flex-wrap items-center gap-2 md:gap-4">
            <Link
              href={`/movie/${movie.id}?type=${isTV ? "tv" : "movie"}`}
              className="flex items-center gap-1.5 md:gap-2 px-3.5 md:px-8 py-1.5 md:py-3.5 bg-primary hover:bg-primary-hover text-white font-bold text-[11px] md:text-[15px] rounded-md md:rounded-xl transition-colors"
              style={{ boxShadow: "0 8px 25px rgba(139,92,246,0.4)" }}
            >
              <Play className="w-[14px] h-[14px] md:w-[18px] md:h-[18px] fill-white" />
              {t("watchNow")}
            </Link>
            <Link
              href={`/movie/${movie.id}?type=${isTV ? "tv" : "movie"}`}
              className="flex items-center gap-1.5 md:gap-2 px-3.5 md:px-8 py-1.5 md:py-3.5 bg-white/10 hover:bg-white/15 text-white font-bold text-[11px] md:text-[15px] rounded-md md:rounded-xl backdrop-blur-sm transition-colors border border-white/15"
            >
              {t("moreInfo")}
            </Link>
          </div>
        </div>
      </div>

      {/* Dot indicators */}
      <div className="absolute bottom-10 left-6 lg:left-10 z-20 flex items-center gap-2.5">
        {Array.from({ length: count }).map((_, idx) => (
          <button
            key={idx}
            onClick={() => goTo(idx)}
            aria-label={`Go to slide ${idx + 1}`}
            className={`transition-all duration-400 rounded-full h-1.5 cursor-pointer
              ${idx === currentIndex ? "w-8 bg-primary" : "w-2.5 bg-white/30 hover:bg-white/50"}`}
          />
        ))}
      </div>
    </section>
  );
});
