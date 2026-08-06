"use client";

import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, setDoc, deleteDoc, onSnapshot } from "firebase/firestore";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { sanitizeFirestoreData } from "@/lib/sanitize";

interface WatchlistButtonProps {
  movieId: number;
  title: string;
  posterPath: string | null;
  voteAverage: number;
  mediaType?: "movie" | "tv";
}

export default function WatchlistButton({
  movieId,
  title,
  posterPath,
  voteAverage,
  mediaType,
}: WatchlistButtonProps) {
  const [user, setUser] = useState<User | null>(null);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [loading, setLoading] = useState(false);
  const { t } = useLanguage();

  // Subscribe to auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to Firestore watchlist status in real-time
  useEffect(() => {
    if (!user) {
      queueMicrotask(() => setInWatchlist(false));
      return;
    }
    const docRef = doc(db, "users", user.uid, "watchlist", String(movieId));
    const unsubscribe = onSnapshot(docRef, (snap) => {
      setInWatchlist(snap.exists());
    });
    return () => unsubscribe();
  }, [user, movieId]);

  const handleToggle = async () => {
    if (!user) {
      alert(t("signInToManage"));
      return;
    }

    setLoading(true);
    const docRef = doc(db, "users", user.uid, "watchlist", String(movieId));
    try {
      if (inWatchlist) {
        await deleteDoc(docRef);
      } else {
        const payload: any = {
          movieId,
          title,
          voteAverage,
          mediaType: mediaType || "movie",
          addedAt: new Date().toISOString(),
          posterPath: posterPath
        };
        
        const sanitizedPayload = sanitizeFirestoreData(payload);
        if (sanitizedPayload) {
          await setDoc(docRef, sanitizedPayload, { merge: true });
        }
      }
    } catch (error) {
      console.error("Watchlist toggle error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className={`flex items-center gap-2.5 px-6 py-3.5 rounded-full font-bold text-base transition-all duration-300 border ${
        inWatchlist
          ? "bg-primary/20 border-primary text-primary hover:bg-primary/30 shadow-[0_0_20px_rgba(139,92,246,0.3)]"
          : "bg-white/5 border-white/10 text-silver hover:bg-white/10"
      } ${loading ? "opacity-50 cursor-not-allowed" : "hover:scale-105 active:scale-95"}`}
      aria-label={inWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
    >
      <svg
        className={`w-5 h-5 transition-all duration-300 ${inWatchlist ? "fill-primary" : "fill-none stroke-current"}`}
        viewBox="0 0 24 24"
        strokeWidth={inWatchlist ? 0 : 2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
        />
      </svg>
      {loading ? t("saving") : inWatchlist ? t("inWatchlist") : t("addToWatchlist")}
    </button>
  );
}
