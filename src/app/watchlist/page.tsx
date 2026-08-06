"use client";

import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, onSnapshot, deleteDoc, doc } from "firebase/firestore";
import Navbar from "@/components/layout/Navbar";
import Image from "next/image";
import Link from "next/link";
import { IMAGE_BASE_URL_W500 } from "@/lib/tmdb";
import { Trash2, Heart, Star } from "lucide-react";

interface WatchlistItem {
  movieId: number;
  title: string;
  posterPath: string | null;
  voteAverage: number;
  addedAt: string;
  mediaType?: "movie" | "tv";
}

export default function WatchlistPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<WatchlistItem[]>([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }
    const col = collection(db, "users", user.uid, "watchlist");
    const unsub = onSnapshot(col, (snap) => {
      const data = snap.docs.map(d => d.data() as WatchlistItem);
      setItems(data.sort((a, b) => (b.addedAt > a.addedAt ? 1 : -1)));
    });
    return () => unsub();
  }, [user]);

  const remove = async (movieId: number) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "watchlist", String(movieId)));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <main className="min-h-screen bg-background flex flex-col overflow-x-hidden">
      <Navbar />
      <div className="pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-[1400px] mx-auto w-full">
        <h1 className="text-3xl font-black text-text mb-8 flex items-center gap-3 tracking-tight">
          <Heart className="w-8 h-8 text-primary fill-primary" />
          My Watchlist
        </h1>

        {loading && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] bg-surface rounded-xl animate-pulse" />
            ))}
          </div>
        )}

        {!loading && !user && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Heart className="w-16 h-16 text-silver/20 mb-4" />
            <h2 className="text-2xl font-bold text-text mb-2">Sign in to view your watchlist</h2>
            <p className="text-silver text-sm max-w-sm">
              Save movies and TV shows to watch later by signing in with Google.
            </p>
          </div>
        )}

        {!loading && user && items.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Heart className="w-16 h-16 text-silver/20 mb-4" />
            <h2 className="text-2xl font-bold text-text mb-2">Your watchlist is empty</h2>
            <p className="text-silver text-sm max-w-sm">
              Browse movies and shows and hit the heart icon to save them here.
            </p>
            <Link href="/" className="mt-6 px-6 py-3 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl transition-colors">
              Browse Now
            </Link>
          </div>
        )}

        {!loading && user && items.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {items.map((item) => (
              <div key={item.movieId} className="group relative">
                <Link href={`/movie/${item.movieId}${item.mediaType ? `?type=${item.mediaType}` : ""}`} className="block">
                  <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-surface border border-white/5
                                  group-hover:border-primary/40 group-hover:-translate-y-1 group-hover:scale-[1.02]
                                  transition-all duration-300 shadow-md group-hover:shadow-[0_16px_40px_rgba(139,92,246,0.2)]">
                    {item.posterPath ? (
                      <Image
                        src={`${IMAGE_BASE_URL_W500}${item.posterPath}`}
                        alt={item.title}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 200px"
                        className="object-cover group-hover:scale-105 group-hover:brightness-75 transition-all duration-500"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-silver/30 text-xs">No Image</div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-black/60 px-1.5 py-0.5 rounded">
                      <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                      <span className="text-white text-[10px] font-bold">{item.voteAverage?.toFixed(1)}</span>
                    </div>
                  </div>
                  <p className="mt-2 text-text text-[13px] font-bold line-clamp-1 px-0.5">{item.title}</p>
                </Link>
                <button
                  onClick={() => remove(item.movieId)}
                  className="absolute top-2 right-2 p-1.5 bg-danger/80 hover:bg-danger rounded-full text-white
                             opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                  aria-label="Remove from watchlist"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
