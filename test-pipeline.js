// test-pipeline.js
import { resolveStreamingSources } from "./src/lib/streamingResolver.js";
import { getDynamicProviders } from "./src/lib/providerRegistry.js";
import { providers } from "./src/lib/providers.js";

async function run() {
    console.log("=== STARTING PIPELINE TRACE ===");
    console.log("Input: tmdbId=969681, type=movie");
    
    console.log("\n--- STAGE: Emergency Registry ---");
    console.log("Providers available:", providers.length);
    console.log("Names:", providers.map(p => p.id).join(", "));
    
    console.log("\n--- STAGE: Firestore Registry ---");
    let dynamicMeta = null;
    try {
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout")), 5000));
        dynamicMeta = await Promise.race([getDynamicProviders(), timeoutPromise]);
        console.log("Dynamic Providers Fetched:", dynamicMeta ? dynamicMeta.length : 0);
    } catch (e) {
        console.log("Firestore Fetch Failed:", e.message);
    }

    console.log("\n--- STAGE: Resolver Pipeline ---");
    try {
        const result = await resolveStreamingSources("969681", "movie");
        console.log("Result received!");
        console.log("Total Providers returned:", result.providers.length);
        result.providers.forEach((p, idx) => {
            console.log(`[${idx}] ${p.providerId} | Score: ${p.dynamicScore} | Strategies: ${p.strategies?.length || 0}`);
        });
    } catch (e) {
        console.log("Resolver Error:", e.stack);
    }
}

run();
