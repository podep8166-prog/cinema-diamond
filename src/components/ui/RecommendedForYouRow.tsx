"use client";

import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import MovieRow from "@/components/ui/MovieRow";
import { Movie } from "@/lib/tmdb";

// We fetch recommendations based on the last watched item
async function fetchRecommendations(itemId: number, type: "movie" | "tv") {
  const TMDB_API_KEY = "7ed4e22f7350f5d715e45af0345641bc";
  const url = `https://api.themoviedb.org/3/${type}/${itemId}/recommendations?api_key=${TMDB_API_KEY}&language=en-US&page=1`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    return (data.results || []).map((item: any) => ({
      ...item,
      media_type: item.media_type || type
    }));
  } catch (e) {
    return [];
  }
}

async function fetchTrendingFallback() {
  const TMDB_API_KEY = "7ed4e22f7350f5d715e45af0345641bc";
  const url = `https://api.themoviedb.org/3/trending/all/day?api_key=${TMDB_API_KEY}&language=en-US`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    return data.results || [];
  } catch (e) {
    return [];
  }
}

export default function RecommendedForYouRow() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    
    const loadRecs = async (history: any[]) => {
      if (history.length > 0) {
        // Use the most recently watched item to get recommendations
        const lastWatched = history[history.length - 1];
        const recs = await fetchRecommendations(lastWatched.id, lastWatched.media_type || "movie");
        if (isMounted) {
          if (recs.length > 0) {
            setMovies(recs);
          } else {
            const fallback = await fetchTrendingFallback();
            setMovies(fallback);
          }
        }
      } else {
        const fallback = await fetchTrendingFallback();
        if (isMounted) setMovies(fallback);
      }
      if (isMounted) setLoading(false);
    };

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            const continueWatching = data.continueWatching || [];
            await loadRecs(continueWatching);
            return;
          }
        } catch (e) {
          console.error("Failed to load recommendations", e);
        }
      }
      
      // Fallback if not logged in or failed
      const fallback = await fetchTrendingFallback();
      if (isMounted) {
        setMovies(fallback);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      unsub();
    };
  }, []);

  if (loading || movies.length === 0) return null;

  return (
    <MovieRow 
      title="Recommended For You" 
      movies={movies} 
    />
  );
}
