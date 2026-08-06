"use client";

import Image from "next/image";
import Link from "next/link";
import { IMAGE_BASE_URL_W500, Movie } from "@/lib/tmdb";
import { Play, Heart, Star } from "lucide-react";
import { memo, useCallback } from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface MovieCardProps {
  movie: Movie;
  progress?: number;
}

// No framer-motion springs per card — they cause 100+ spring instances on a row
// CSS-only hover effects achieve the same feel at zero JS cost
const MovieCard = memo(function MovieCard({ movie, progress }: MovieCardProps) {
  const { t } = useLanguage();
  const title = movie.title || movie.name || "Unknown Title";
  const date = movie.release_date || movie.first_air_date || "";
  const year = date ? new Date(date).getFullYear() : null;
  const rating = movie.vote_average ? movie.vote_average.toFixed(1) : null;
  const isTV = movie.media_type === "tv" || (!movie.title && !!movie.name);

  return (
    <Link href={`/movie/${movie.id}?type=${isTV ? "tv" : "movie"}`} className="group block w-full" tabIndex={0} aria-label={title} draggable={false}>
      <div className="relative w-full aspect-[2/3] rounded-xl overflow-hidden bg-surface border border-white/5 shadow-md
                      transition-all duration-300 ease-out
                      md:group-hover:shadow-[0_16px_40px_rgba(139,92,246,0.25)]
                      md:group-hover:border-primary/40
                      md:group-hover:-translate-y-1
                      md:group-hover:scale-[1.03]"
      >
        {/* Poster Image */}
        {movie.poster_path ? (
          <Image
            src={`${IMAGE_BASE_URL_W500}${movie.poster_path}`}
            alt={title}
            fill
            sizes="(max-width: 640px) 160px, 200px"
            className="object-cover transition-transform duration-500 md:group-hover:scale-105 md:group-hover:brightness-75"
            loading="lazy"
            draggable={false}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-silver/40 text-xs font-medium bg-surface">
            No Image
          </div>
        )}

        {/* Dark gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />

        {/* Play overlay - pointer-events-none ensures touch passes through to Link */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
          <div className="w-12 h-12 bg-primary/90 rounded-full flex items-center justify-center shadow-[0_0_25px_rgba(139,92,246,0.7)] border border-white/20">
            <Play className="w-5 h-5 text-white ml-0.5 fill-white" />
          </div>
        </div>

        {/* Type badge */}
        <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/70 backdrop-blur-sm border border-white/10 text-silver/80 text-[9px] font-bold rounded uppercase tracking-wider">
          {isTV ? t("series") : t("movie")}
        </div>

        {/* Watchlist heart */}
        <button
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
          className="absolute top-2 right-2 p-1.5 bg-black/60 backdrop-blur-sm border border-white/10 rounded-full text-silver
                     opacity-100 md:opacity-0 md:group-hover:opacity-100 md:-translate-y-1 md:group-hover:translate-y-0
                     transition-all duration-200 hover:text-white hover:bg-primary/80 z-20"
          aria-label="Add to watchlist"
        >
          <Heart className="w-3.5 h-3.5" />
        </button>

        {/* Progress bar */}
        {progress !== undefined && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/15">
            <div className="h-full bg-primary" style={{ width: `${progress}%` }} />
          </div>
        )}

        {/* Footer info */}
        <div className="absolute bottom-0 left-0 right-0 p-1.5 md:p-3 md:translate-y-2 md:group-hover:translate-y-0 transition-transform duration-300">
          <h3 className="text-text font-bold text-[clamp(10px,3.2vw,14px)] md:text-[13px] leading-tight mb-1 md:mb-1.5 line-clamp-1">{title}</h3>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 bg-black/60 px-1 md:px-1.5 py-0.5 rounded">
              <Star className="w-2 h-2 md:w-2.5 md:h-2.5 text-yellow-400 fill-yellow-400" />
              <span className="text-text text-[clamp(9px,2.5vw,11px)] md:text-[10px] font-bold">{rating ?? "NR"}</span>
            </div>
            {year && <span className="text-silver/70 text-[clamp(9px,2.5vw,11px)] md:text-[10px] font-bold">{year}</span>}
          </div>
        </div>
      </div>
    </Link>
  );
});

export default MovieCard;
