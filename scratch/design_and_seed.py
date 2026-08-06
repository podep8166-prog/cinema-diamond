import os
import subprocess

def write_file(path, content):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(content.strip() + "\n")
    print(f"Wrote {path}")

# 1. Update providerRegistry.ts
write_file(r"c:\hager.move\src\lib\providerRegistry.ts", """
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
""")

# 2. Update streamingResolver.ts to use new DynamicProvider field names
write_file(r"c:\hager.move\src\lib\streamingResolver.ts", """
import { providers as staticEmergencyProviders, SearchContext } from "./providers";
import { fetchConsumetStream } from "./consumet";
import { getStrategyPriority, StrategyConfig } from "./strategyRegistry";
import { resolveMetadata } from "./metadataResolver";
import { EpisodeMapping, getAlternativeMapping } from "./alternativeMapping";
import { logger } from "./logger";
import { classifyContent } from "./contentClassifier";
import { getDynamicProviders, DynamicProvider } from "./providerRegistry";

export interface ExtendedSearchStrategy {
  strategy: string;
  url: string;
  mappingType: string;
  seasonUsed: number;
  episodeUsed: number;
}

export interface ResolvedStream {
  providerId: string;
  providerName: string;
  priority: number;
  isDirect: boolean;
  timeout?: number;
  retryLimit?: number;
  strategies?: ExtendedSearchStrategy[];
  subtitles?: any[];
  dynamicScore?: number; 
}

export async function resolveStreamingSources(
  tmdbId: string, 
  type: "movie" | "tv" | "anime", 
  season?: number, 
  episode?: number,
  preferredProviderId?: string
): Promise<{ providers: ResolvedStream[], initialPlayback?: ResolvedStream | null }> {
  
  // 1. Fetch Metadata
  const resolvedMeta = await resolveMetadata(tmdbId, type === "anime" ? "tv" : type);
  
  // 2. Classify Content
  const contentClass = classifyContent(resolvedMeta, type);
  const originCountry = resolvedMeta?.tmdb?.origin_country?.[0] || "";
  const originLang = resolvedMeta?.tmdb?.original_language || "";

  // 3. Build Search Context
  const searchCtx: SearchContext = {
      tmdbId,
      imdbId: resolvedMeta?.tmdb?.external_ids?.imdb_id || null,
      tvdbId: resolvedMeta?.tmdb?.external_ids?.tvdb_id || null,
      title: resolvedMeta?.tmdb?.name || resolvedMeta?.tmdb?.title || null,
      originalTitle: resolvedMeta?.tmdb?.original_name || resolvedMeta?.tmdb?.original_title || null,
      year: resolvedMeta?.tmdb?.first_air_date?.substring(0,4) || resolvedMeta?.tmdb?.release_date?.substring(0,4) || null,
      season: season || 1,
      episode: episode || 1,
      type: contentClass
  };

  // 4. Get Alternative Mappings
  const mappings = await getAlternativeMapping(searchCtx);
  if (mappings.length === 0) {
      mappings.push({ type: "standard", season: season || 1, episode: episode || 1 });
  }

  // 5. Fetch AI Provider Registry
  const dynamicMeta = await getDynamicProviders();

  // 6. Merge Dynamic Metadata with Static Pluggable Logic
  const activeProviders = staticEmergencyProviders.map(sp => {
     if (dynamicMeta) {
        const meta = dynamicMeta.find(m => m.id === sp.id); // Fixed: m.id
        if (meta) {
           return {
               ...sp,
               enabled: meta.enabled,
               priority: meta.basePriority,
               dynamicData: meta 
           };
        }
     }
     // Emergency Fallback Scoring
     return { ...sp, dynamicData: { healthScore: 50, adsLevel: "medium", latencyMs: 500, regionWeights: {}, languageWeights: {} } as DynamicProvider };
  }).filter(p => {
      if (!p.enabled) return false;
      if (type === "anime" && !p.supportsAnime) return false;
      if (type === "tv" && !p.supportsTV) return false;
      if (type === "movie" && !p.supportsMovies) return false;
      return true;
  });

  const embedProviders: ResolvedStream[] = [];

  // 7. Generate & Validate BEFORE Ranking
  activeProviders.forEach(p => {
    const extendedStrategies: ExtendedSearchStrategy[] = [];
    
    mappings.forEach(mapping => {
        const generated = p.generateStrategies(searchCtx, mapping);
        if (generated.length > 0) {
            extendedStrategies.push(...generated.map(s => ({
                strategy: s.strategy,
                url: s.url,
                mappingType: mapping.type,
                seasonUsed: mapping.season,
                episodeUsed: mapping.episode
            })));
        }
    });

    if (extendedStrategies.length > 0) {
        extendedStrategies.sort((a, b) => getStrategyPriority(b.strategy) - getStrategyPriority(a.strategy));
        
        // Calculate AI Score
        let score = (100 - (p.priority * 10));
        const dd = p.dynamicData;
        
        score += (dd.healthScore || 50); 
        
        // Regional AI Weight (Fixed: regionWeights)
        if (originCountry && dd.regionWeights?.[originCountry]) score += dd.regionWeights[originCountry];
        if (originLang && dd.languageWeights?.[originLang]) score += dd.languageWeights[originLang];
        
        if (contentClass === "turkish" && dd.regionWeights?.["TR"]) score += dd.regionWeights["TR"];
        if (contentClass === "anime" && dd.regionWeights?.["JP"]) score += dd.regionWeights["JP"];
        if (contentClass === "kdrama" && dd.regionWeights?.["KR"]) score += dd.regionWeights["KR"];
        
        if (dd.adsLevel === "high") score -= 30;
        else if (dd.adsLevel === "none") score += 20;
        
        const latency = dd.latencyMs || 500;
        if (latency < 300) score += 15;
        if (latency > 800) score -= 20;
        
        if (preferredProviderId && p.id === preferredProviderId) {
            score += 1000;
        }

        embedProviders.push({
            providerId: p.id,
            providerName: p.name,
            priority: p.priority,
            timeout: p.timeout,
            retryLimit: p.retryLimit,
            isDirect: false,
            strategies: extendedStrategies,
            dynamicScore: score
        });
    }
  });

  // 8. Rank by AI Score
  embedProviders.sort((a, b) => (b.dynamicScore || 0) - (a.dynamicScore || 0));

  let initialPlayback: ResolvedStream | null = null;
  
  if (type === "anime") {
     const consumetData = await fetchConsumetStream(tmdbId, season || 1, episode || 1);
     if (consumetData && consumetData.url) {
         initialPlayback = {
             providerId: "internal_direct",
             providerName: "Consumet (Auto)",
             priority: 0,
             isDirect: true,
             strategies: [{ strategy: "Consumet_HLS", url: consumetData.url, mappingType: "standard", seasonUsed: season || 1, episodeUsed: episode || 1 }],
             subtitles: consumetData.subtitles || []
         };
     }
  }

  return { providers: embedProviders, initialPlayback };
}
""")

# 3. Create scripts/seedProviders.ts
write_file(r"c:\hager.move\scripts\seedProviders.ts", """
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as path from 'path';
import * as fs from 'fs';
import { fileURLToPath } from 'url';

// Hack for __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure service account exists
const serviceAccountPath = path.resolve(__dirname, '../serviceAccountKey.json');
if (!fs.existsSync(serviceAccountPath)) {
    console.error("❌ ERROR: serviceAccountKey.json not found at " + serviceAccountPath);
    console.error("Please ensure the Firebase Admin credentials are available.");
    process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

if (getApps().length === 0) {
    initializeApp({
        credential: cert(serviceAccount)
    });
}

const db = getFirestore();

const providers = [
  {
    id: "vidme",
    name: "Server 1 (VidSrc ME)",
    enabled: true,
    basePriority: 1,
    supportsMovies: true,
    supportsTV: true,
    supportsAnime: true,
    adsLevel: "low",
    healthScore: 95,
    regionWeights: { US: 10, UK: 10, CA: 5, AU: 5 },
    languageWeights: { en: 10 },
    latencyMs: 450,
  },
  {
    id: "multi",
    name: "Server 2 (MultiEmbed)",
    enabled: true,
    basePriority: 2,
    supportsMovies: true,
    supportsTV: true,
    supportsAnime: false,
    adsLevel: "medium",
    healthScore: 88,
    regionWeights: { TR: 25, EG: 20, SA: 20, AE: 15, KR: 10 },
    languageWeights: { tr: 25, ar: 25, ko: 10 },
    latencyMs: 500,
  },
  {
    id: "smash",
    name: "Server 3 (SmashyStream)",
    enabled: true,
    basePriority: 3,
    supportsMovies: true,
    supportsTV: true,
    supportsAnime: true,
    adsLevel: "high",
    healthScore: 82,
    regionWeights: { US: 20, IN: 15, PK: 10 },
    languageWeights: { en: 15, hi: 10 },
    latencyMs: 400,
  },
  {
    id: "vidsrcto",
    name: "Server 4 (VidSrc.to)",
    enabled: true,
    basePriority: 4,
    supportsMovies: true,
    supportsTV: true,
    supportsAnime: true,
    adsLevel: "high",
    healthScore: 75,
    regionWeights: { IN: 15, BR: 10, MX: 10 },
    languageWeights: { hi: 15, pt: 10, es: 10 },
    latencyMs: 600,
  },
  {
    id: "2embed",
    name: "Server 5 (2Embed)",
    enabled: true,
    basePriority: 5,
    supportsMovies: true,
    supportsTV: true,
    supportsAnime: false,
    adsLevel: "medium",
    healthScore: 70,
    regionWeights: { EG: 15, SA: 15 },
    languageWeights: { ar: 15 },
    latencyMs: 800,
  },
  {
    id: "internal_direct",
    name: "Consumet (Auto)",
    enabled: true,
    basePriority: 0, // Best
    supportsMovies: false,
    supportsTV: true,
    supportsAnime: true,
    adsLevel: "none",
    healthScore: 99,
    regionWeights: { JP: 30 },
    languageWeights: { ja: 30 },
    latencyMs: 250,
  }
];

async function seed() {
    console.log("🚀 Starting Provider Intelligence V2.0 Firestore Seeder...");
    const collectionRef = db.collection("providers");
    
    for (const p of providers) {
        const docRef = collectionRef.doc(p.id);
        const snapshot = await docRef.get();
        
        if (snapshot.exists) {
            console.log(`✔ ${p.id} already exists in Firestore. (Skipped)`);
        } else {
            const payload = {
                ...p,
                createdAt: Date.now(),
                updatedAt: Date.now(),
                version: "2.0.0"
            };
            await docRef.set(payload);
            console.log(`✅ ${p.id} successfully inserted.`);
        }
    }
    
    console.log("🎉 Seed completed successfully.");
}

seed().catch(console.error);
""")
