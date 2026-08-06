import os
import re

resolver_path = r"c:\hager.move\src\lib\streamingResolver.ts"
with open(resolver_path, "r", encoding="utf-8") as f:
    content = f.read()

# Remove TraceLog interface and ResolverTrace class and resolverTrace export
content = re.sub(r"export interface TraceLog \{.*?\n\}\n", "", content, flags=re.DOTALL)
content = re.sub(r"export class ResolverTrace \{.*?\n\}\n\nexport const resolverTrace = new ResolverTrace\(\);\n", "", content, flags=re.DOTALL)

# Replace usages in streamingResolver.ts
content = content.replace("resolverTrace.logMetadata(metadata.source, metadata.source === \"cache\");", "logger.info(\"ResolverTrace\", `Metadata Cache -> ${metadata.source === 'cache' ? 'HIT' : 'MISS'}`);\n  logger.info(\"ResolverTrace\", `${metadata.source} -> SUCCESS`);")
content = content.replace("resolverTrace.logClassification(contentType);", "logger.info(\"ResolverTrace\", `Content Classifier -> ${contentType}`);")
content = content.replace("resolverTrace.finishAndPrint();", "")

with open(resolver_path, "w", encoding="utf-8") as f:
    f.write(content)

# Now for SmartPlayer.tsx
player_path = r"c:\hager.move\src\components\player\SmartPlayer.tsx"
with open(player_path, "r", encoding="utf-8") as f:
    player_content = f.read()

# Replace resolverTrace logic in attemptNextProvider
old_trace_attempt = """    // We import resolverTrace here globally or assume it's logged via console for strategies
    if ((window as any).resolverTrace) {
        const strategy = currentProvider.strategies[strategyIndex];
        (window as any).resolverTrace.logStrategyAttempt(strategy.strategy, strategy.mappingType, false, reason);
    }"""
new_trace_attempt = """    const strategy = currentProvider.strategies[strategyIndex];
    if (strategy) {
        import("@/lib/logger").then(({ logger }) => {
            logger.info("ResolverTrace", `Strategy -> ${strategy.strategy} (${strategy.mappingType}) FAILED (${reason})`);
        });
    }"""
player_content = player_content.replace(old_trace_attempt, new_trace_attempt)

# Replace resolverTrace logic in handleIframeLoad
old_trace_success = """      if ((window as any).resolverTrace) {
        const strategy = currentProvider.strategies[strategyIndex];
        (window as any).resolverTrace.logStrategyAttempt(strategy.strategy, strategy.mappingType, true);
        (window as any).resolverTrace.finishAndPrint();
      }"""
new_trace_success = """      const strategy = currentProvider.strategies[strategyIndex];
      if (strategy) {
          import("@/lib/logger").then(({ logger }) => {
              logger.info("ResolverTrace", `Strategy -> ${strategy.strategy} (${strategy.mappingType}) SUCCESS`);
          });
      }"""
player_content = player_content.replace(old_trace_success, new_trace_success)

with open(player_path, "w", encoding="utf-8") as f:
    f.write(player_content)

print("Removed ResolverTrace singleton")
