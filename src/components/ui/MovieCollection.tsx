"use client";

import Image from "next/image";
import Link from "next/link";
import { IMAGE_BASE_URL_W500 } from "@/lib/tmdb";
import { Film, Star } from "lucide-react";

interface CollectionPart {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
  vote_average: number;
}

interface MovieCollectionProps {
  name: string;
  poster_path: string | null;
  parts: CollectionPart[];
  currentId: number;
}

export default function MovieCollection({ name, poster_path, parts, currentId }: MovieCollectionProps) {
  // Sort by release date
  const sorted = [...parts].sort((a, b) => {
    if (!a.release_date) return 1;
    if (!b.release_date) return -1;
    return a.release_date.localeCompare(b.release_date);
  });

  if (sorted.length <= 1) return null;

  return (
    <div className="w-full">
      <div className="flex items-center gap-3 mb-6">
        {poster_path && (
          <Link href={`/movie/${currentId}?type=movie`} className="relative w-12 h-16 rounded-lg overflow-hidden shrink-0 border border-white/10">
            <Image src={`${IMAGE_BASE_URL_W500}${poster_path}`} alt={name} fill className="object-cover" />
          </Link>
        )}
        <div>
          <p className="text-silver/60 text-xs font-bold uppercase tracking-widest mb-0.5">Part of a Collection</p>
          <h3 className="text-xl font-black text-text">{name}</h3>
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar snap-x snap-mandatory">
        {sorted.map((part, idx) => {
          const year = part.release_date ? new Date(part.release_date).getFullYear() : "TBA";
          const isCurrent = part.id === currentId;
          return (
            <Link
              key={part.id}
              href={`/movie/${part.id}?type=movie`}
              className={`shrink-0 w-36 snap-start group relative rounded-xl overflow-hidden border transition-all duration-300
                ${isCurrent
                  ? "border-primary shadow-[0_0_20px_rgba(139,92,246,0.4)]"
                  : "border-white/8 hover:border-primary/50 hover:shadow-[0_8px_30px_rgba(139,92,246,0.2)]"
                }
              `}
            >
              <div className="relative w-full aspect-[2/3] bg-surface">
                {part.poster_path ? (
                  <Image
                    src={`${IMAGE_BASE_URL_W500}${part.poster_path}`}
                    alt={part.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    sizes="144px"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Film className="w-8 h-8 text-silver/20" />
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />

                {/* Part number badge */}
                <div className="absolute top-2 left-2 bg-black/70 backdrop-blur-sm border border-white/10 text-white text-[10px] font-black px-2 py-0.5 rounded">
                  Part {idx + 1}
                </div>

                {/* Currently playing badge */}
                {isCurrent && (
                  <div className="absolute top-2 right-2 bg-primary text-white text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wider">
                    Now
                  </div>
                )}

                <div className="absolute bottom-0 left-0 right-0 p-2.5">
                  <p className="text-white text-[11px] font-bold line-clamp-2 mb-1">{part.title}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-silver/60 text-[10px]">{year}</span>
                    {part.vote_average > 0 && (
                      <div className="flex items-center gap-1">
                        <Star className="w-2.5 h-2.5 text-yellow-400 fill-yellow-400" />
                        <span className="text-silver/70 text-[10px] font-bold">{part.vote_average.toFixed(1)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
