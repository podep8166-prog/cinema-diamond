"use client";

import MovieCard from "@/components/ui/MovieCard";
import { Movie } from "@/lib/tmdb";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { useRef, useCallback, memo } from "react";
import Link from "next/link";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface MovieRowProps {
  title: string;
  translationKey?: string;
  movies: Movie[];
  flag?: string;
  categorySlug?: string;
  progressData?: { [id: number]: number };
}

const MovieRow = memo(function MovieRow({ title, translationKey, movies, flag, categorySlug, progressData }: MovieRowProps) {
  const scrollRef    = useRef<HTMLDivElement>(null);
  const dragStartX   = useRef(0);
  const dragScrollL  = useRef(0);
  const isDragging   = useRef(false);
  const hasDragged   = useRef(false);
  const { t } = useLanguage();
  
  // Use the translation key when provided, otherwise fall back to raw title
  const displayTitle = translationKey ? (t(translationKey) || title) : title;

  const scrollBy = useCallback((dir: "left" | "right") => {
    scrollRef.current?.scrollBy({ left: dir === "right" ? 600 : -600, behavior: "smooth" });
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    // Only apply custom drag logic for mouse. Touch uses native CSS scrolling.
    if (e.pointerType !== "mouse" || !scrollRef.current) return;
    // Do NOT use setPointerCapture here. It retargets pointerup to the container,
    // which prevents the browser from firing a native click event on the anchor tag.
    isDragging.current = true;
    hasDragged.current = false;
    dragStartX.current = e.pageX - scrollRef.current.offsetLeft;
    dragScrollL.current = scrollRef.current.scrollLeft;
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !isDragging.current || !scrollRef.current) return;
    
    const x = e.pageX - scrollRef.current.offsetLeft;
    const delta = x - dragStartX.current;
    if (Math.abs(delta) > 15) {
      hasDragged.current = true;
      e.preventDefault();
      scrollRef.current.scrollLeft = dragScrollL.current - delta * 1.4;
    }
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    isDragging.current = false;
    // reset happens on next down to safely block the ensuing click event
  }, []);

  const viewAllHref = categorySlug ? `/browse/${categorySlug}` : null;

  if (!movies || movies.length === 0) return null;

  return (
    <section className="w-full mb-6 md:mb-10 relative group/section">
      {/* Header */}
      <div className="flex items-center justify-between mb-2 md:mb-5 px-1">
        <h2 className="text-[clamp(15px,4vw,17px)] md:text-[22px] font-bold text-text flex items-center gap-2 md:gap-3 tracking-tight">
          <span className="w-1.5 h-5 md:h-6 bg-primary rounded-full" style={{ boxShadow: "0 0 12px rgba(139,92,246,0.6)" }} />
          {flag && <span className="text-xl md:text-2xl">{flag}</span>}
          {displayTitle}
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => scrollBy("left")}
            className="hidden md:flex w-8 h-8 items-center justify-center rounded-full bg-white/5 border border-white/10 text-silver hover:bg-white/10 hover:text-text transition-colors opacity-0 group-hover/section:opacity-100"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => scrollBy("right")}
            className="hidden md:flex w-8 h-8 items-center justify-center rounded-full bg-white/5 border border-white/10 text-silver hover:bg-white/10 hover:text-text transition-colors opacity-0 group-hover/section:opacity-100"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {viewAllHref ? (
            <Link
              href={viewAllHref}
              className="flex items-center text-[12px] font-bold text-silver hover:text-primary transition-colors gap-1"
            >
              {t("viewAll")}
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <span className="flex items-center text-[12px] font-bold text-silver/40 gap-1 cursor-default select-none">
              {t("viewAll")} <ChevronRight className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      </div>

      {/* Scroll Container */}
      <div className="relative">
        <div
          ref={scrollRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="flex gap-2 md:gap-4 overflow-x-auto pb-6 pt-1 no-scrollbar select-none cursor-grab active:cursor-grabbing touch-pan-x touch-pan-y"
        >
          {movies.slice(0, 20).map((movie) => (
            /*
             * We do NOT disable pointerEvents on the wrapper div anymore.
             * Instead, the MovieCard's Link click handler checks hasDragged.
             * This means the hover state always works, and clicks always fire.
             * Drag is detected by hasDragged ref which is synchronous.
             */
            <div
              key={movie.id}
              className="shrink-0 w-[28vw] sm:w-[24vw] md:w-[165px] lg:w-[180px]"
              // If a genuine mouse drag occurred, block the ensuing click natively.
              // For touch, hasDragged will be false, so it never blocks.
              onClickCapture={(e) => { 
                if (hasDragged.current) {
                  e.preventDefault();
                  e.stopPropagation();
                  hasDragged.current = false;
                }
              }}
            >
              <MovieCard movie={movie} progress={progressData?.[movie.id]} />
            </div>
          ))}
        </div>

        {/* Fade edge */}
        <div className="absolute top-0 right-0 h-full w-16 bg-gradient-to-l from-background to-transparent pointer-events-none" />
      </div>
    </section>
  );
});

export default MovieRow;
