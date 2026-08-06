import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { fetchMovieDetails } from "@/lib/tmdb";
import { fetchOMDbData } from "@/lib/omdb";
import { fetchTVMazeByIMDb, fetchTVMazeByTVDB } from "@/lib/tvmaze";

const CACHE_COLLECTION = "metadata_cache";
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

export interface ResolvedMetadata {
  tmdb: any;
  omdb: any | null;
  tvmaze: any | null;
  mergedAt: number;
  source: "cache" | "fresh";
}

/**
 * Resolves metadata by checking the Firebase cache first, then querying TMDB, OMDb, and TVMaze.
 * Merges the results deterministically without overwriting TMDB's core data, and caches the result.
 */
export async function resolveMetadata(tmdbId: string, type: "movie" | "tv"): Promise<ResolvedMetadata | null> {
  if (!tmdbId) return null;

  const docId = `${type}_${tmdbId}`;
  const docRef = doc(db, CACHE_COLLECTION, docId);

  try {
    // 1. Check Firebase Cache
    // Timeout wrapper for getDoc to prevent infinite hanging
    console.log('[DEBUG-META] ENTER: Firebase getDoc');
    const tt0 = Date.now();
    const docSnap = await Promise.race([
      getDoc(docRef),
      new Promise<any>((_, reject) => setTimeout(() => reject(new Error("Firebase getDoc timeout")), 5000))
    ]);
    console.log('[DEBUG-META] EXIT: Firebase getDoc | Time: ' + (Date.now() - tt0) + 'ms');
    if (docSnap.exists()) {
      const data = docSnap.data() as ResolvedMetadata;
      const now = Date.now();
      
      // Cache Hit and TTL has not expired
      if (data.mergedAt && now - data.mergedAt < CACHE_TTL_MS) {
        return {
          ...data,
          source: "cache"
        };
      }
    }
  } catch (error) {
    console.error("Firebase cache read error:", error);
    // Proceed to fetch fresh data if cache read fails
  }

  // 2. Cache Miss or Expired - Fetch Fresh from TMDB
  console.log('[DEBUG-META] ENTER: fetchMovieDetails');
  const tt1 = Date.now();
  const tmdbData = await fetchMovieDetails(tmdbId, "en-US", type);
  console.log('[DEBUG-META] EXIT: fetchMovieDetails | Time: ' + (Date.now() - tt1) + 'ms');
  if (!tmdbData) {
    return null; // TMDB is the source of truth, if it fails, we fail.
  }

  // Extract external IDs
  const imdbId = tmdbData.external_ids?.imdb_id || null;
  const tvdbId = tmdbData.external_ids?.tvdb_id || null;

  // 3. Fetch from OMDb (only if we have an IMDb ID)
  let omdbData = null;
  if (imdbId) {
    console.log('[DEBUG-META] ENTER: fetchOMDbData');
    const tt2 = Date.now();
    omdbData = await fetchOMDbData(imdbId);
    console.log('[DEBUG-META] EXIT: fetchOMDbData | Time: ' + (Date.now() - tt2) + 'ms');
  }

  // 4. Fetch from TVMaze (only for TV shows)
  let tvmazeData = null;
  if (type === "tv") {
    if (tvdbId) {
      console.log('[DEBUG-META] ENTER: fetchTVMazeByTVDB');
      const tt3 = Date.now();
      tvmazeData = await fetchTVMazeByTVDB(tvdbId);
      console.log('[DEBUG-META] EXIT: fetchTVMazeByTVDB | Time: ' + (Date.now() - tt3) + 'ms');
    }
    if (!tvmazeData && imdbId) {
      console.log('[DEBUG-META] ENTER: fetchTVMazeByIMDb');
      const tt4 = Date.now();
      tvmazeData = await fetchTVMazeByIMDb(imdbId);
      console.log('[DEBUG-META] EXIT: fetchTVMazeByIMDb | Time: ' + (Date.now() - tt4) + 'ms');
    }
  }

  // 5. Merge Metadata Safely
  // We keep the individual source objects separate in the cache document, 
  // which prevents overwriting and allows consumers to pick exactly what they need.
  const resolvedData: ResolvedMetadata = {
    tmdb: tmdbData,
    omdb: omdbData,
    tvmaze: tvmazeData,
    mergedAt: Date.now(),
    source: "fresh"
  };

  // 6. Save Cache
  try {
    // We don't block the return on the cache save
    console.log('[DEBUG-META] ENTER (Fire-and-forget): Firebase setDoc');
    setDoc(docRef, resolvedData, { merge: true }).then(() => console.log('[DEBUG-META] EXIT (Async): Firebase setDoc')).catch(err => {
      console.error("Firebase cache write error (background):", err);
    });
  } catch (error) {
    console.error("Firebase cache write error:", error);
  }

  return resolvedData;
}
