import { db } from "../src/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";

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
    basePriority: 0,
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
    console.log("🚀 Starting Provider Intelligence V2.0 Firestore Seeder (Client SDK)...");
    if (!db) {
        console.error("❌ ERROR: Firebase DB instance is not initialized.");
        process.exit(1);
    }
    
    for (const p of providers) {
        const docRef = doc(db, "providers", p.id);
        const snapshot = await getDoc(docRef);
        
        if (snapshot.exists()) {
            console.log(`✔ ${p.id} already exists in Firestore. (Skipped)`);
        } else {
            const payload = {
                ...p,
                createdAt: Date.now(),
                updatedAt: Date.now(),
                version: "2.0.0"
            };
            await setDoc(docRef, payload);
            console.log(`✅ ${p.id} successfully inserted.`);
        }
    }
    
    console.log("🎉 Seed completed successfully.");
    process.exit(0); // Exit cleanly
}

seed().catch(err => {
    console.error("Fatal Error", err);
    process.exit(1);
});
