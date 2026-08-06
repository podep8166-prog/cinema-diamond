"use client";

import { useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { getWatchHistory, WatchHistoryEntry } from "@/lib/history";
import MovieRow from "@/components/ui/MovieRow";
import { Movie } from "@/lib/tmdb";

export default function ContinueWatchingRow() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasUser, setHasUser] = useState(false);
  const [progressData, setProgressData] = useState<{ [id: number]: number }>({});

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setHasUser(true);
        try {
          const history = await getWatchHistory(user.uid);
          
          if (history.length > 0) {
            const mappedMovies: Movie[] = history.map((item: WatchHistoryEntry) => ({
              id: Number(item.tmdbId),
              title: item.title,
              name: item.title,
              poster_path: item.poster,
              backdrop_path: item.backdrop,
              media_type: item.mediaType === "anime" ? "tv" : item.mediaType,
              vote_average: 0,
              vote_count: 0,
              overview: ""
            }));
            
            const progressMap: { [id: number]: number } = {};
            history.forEach((item) => {
              if (item.lastPosition) progressMap[Number(item.tmdbId)] = item.lastPosition;
            });

            setMovies(mappedMovies);
            setProgressData(progressMap);
          } else {
            setMovies([]);
          }
        } catch (e) {
          console.error("Failed to load continue watching", e);
        }
      } else {
        setHasUser(false);
        setMovies([]);
      }
      setLoading(false);
    });

    return () => unsub();
  }, []);

  if (loading || !hasUser || movies.length === 0) return null;

  return (
    <MovieRow 
      title="Continue Watching" 
      movies={movies} 
      progressData={progressData} 
    />
  );
}
