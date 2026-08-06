import re

file_path = r"c:\hager.move\src\components\player\SmartPlayer.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Extract the skip effect
skip_effect = """
  // Skip providers with null URLs (e.g. failed Consumet)
  useEffect(() => {
    if (currentProvider && currentProvider.url === null && !hasExhaustedAll && !isLoading) {
      attemptNextProvider(false);
    } else if (currentProvider && currentProvider.url === null && isLoading) {
      // If we land on it while loading, immediately skip
      attemptNextProvider(false);
    }
  }, [currentProvider, attemptNextProvider, hasExhaustedAll, isLoading]);
"""

# Remove the skip effect from its current location
content = content.replace(skip_effect, "")

# Insert it AFTER attemptNextProvider
attempt_next = r"  const attemptNextProvider = useCallback\(\(isTimeout = false\) => \{[\s\S]*?\}, \[providerIndex, sortedProviders\.length, currentProvider, isOffline\]\);"

match = re.search(attempt_next, content)
if match:
    insert_pos = match.end()
    content = content[:insert_pos] + "\n" + skip_effect + content[insert_pos:]
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("Fixed useEffect position")
else:
    print("Could not find attemptNextProvider")
