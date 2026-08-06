import { db } from "@/lib/firebase";
import { doc, setDoc, getDocs, collection, query, orderBy, deleteDoc, getDoc, writeBatch } from "firebase/firestore";
import { sanitizeFirestoreData } from "@/lib/sanitize";

export interface WatchHistoryEntry {
  tmdbId: string;
  mediaType: "movie" | "tv" | "anime";
  title: string;
  poster: string;
  backdrop: string;
  releaseYear: string;
  runtime?: number;
  season?: number;
  episode?: number;
  provider: string;
  lastWatched: number;
  updatedAt: number;
  lastPosition?: number; // In seconds, if we ever support tracking it natively
  language?: string;
  region?: string;
}

/**
 * Saves a title to the user's watch history subcollection.
 * Uses merge: true to avoid creating duplicates.
 */
export async function saveWatchHistory(uid: string, entry: WatchHistoryEntry) {
  if (!uid || !entry.tmdbId) return;
  
  try {
    const historyRef = doc(db, "users", uid, "history", String(entry.tmdbId));
    
    const sanitizedEntry = sanitizeFirestoreData(entry);
    if (!sanitizedEntry) return;

    await setDoc(historyRef, sanitizedEntry, { merge: true });
  } catch (error) {
    console.error("Error saving watch history:", error);
  }
}

/**
 * Fetches the user's entire watch history, sorted by lastWatched descending.
 */
export async function getWatchHistory(uid: string): Promise<WatchHistoryEntry[]> {
  if (!uid) return [];
  
  try {
    const historyRef = collection(db, "users", uid, "history");
    const q = query(historyRef, orderBy("lastWatched", "desc"));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => doc.data() as WatchHistoryEntry);
  } catch (error) {
    console.error("Error fetching watch history:", error);
    return [];
  }
}

/**
 * Clears the user's entire watch history via a batched write.
 */
export async function clearWatchHistory(uid: string) {
  if (!uid) return;
  
  try {
    const historyRef = collection(db, "users", uid, "history");
    const snapshot = await getDocs(historyRef);
    
    const batch = writeBatch(db);
    snapshot.docs.forEach((docSnap) => {
      batch.delete(docSnap.ref);
    });
    
    await batch.commit();
  } catch (error) {
    console.error("Error clearing watch history:", error);
  }
}

/**
 * Gets a specific history entry for resuming.
 */
export async function getHistoryEntry(uid: string, tmdbId: string): Promise<WatchHistoryEntry | null> {
  if (!uid || !tmdbId) return null;
  
  try {
    const docRef = doc(db, "users", uid, "history", String(tmdbId));
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as WatchHistoryEntry;
    }
    return null;
  } catch (error) {
    console.error("Error fetching specific history entry:", error);
    return null;
  }
}
