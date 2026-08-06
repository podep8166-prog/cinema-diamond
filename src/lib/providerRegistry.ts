import { db } from './firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';

export interface DynamicProvider {
  id: string;
  name: string;
  enabled: boolean;
  basePriority: number;
  supportsMovies: boolean;
  supportsTV: boolean;
  supportsAnime: boolean;
  regionWeights: Record<string, number>;
  languageWeights: Record<string, number>;
  healthScore: number;
  adsLevel: "none" | "low" | "medium" | "high" | "blocked";
  latencyMs: number;
  updatedAt?: number;
  createdAt?: number;
  version?: string;
}

let memoryCache: DynamicProvider[] | null = null;
let lastFetch = 0;

export async function getDynamicProviders(): Promise<DynamicProvider[] | null> {
  if (memoryCache && Date.now() - lastFetch < 60000) {
    return memoryCache; 
  }
  if (!db) return null;
  try {
    const q = query(collection(db, "providers"), where("enabled", "==", true));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const providers = snapshot.docs.map(doc => doc.data() as DynamicProvider);
      memoryCache = providers;
      lastFetch = Date.now();
      return providers;
    }
  } catch (e) {
    console.error("[ProviderRegistry] Firestore failed. Falling back to Emergency Registry.", e);
  }
  return null;
}
