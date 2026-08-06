import re

file_path = r"c:\hager.move\src\components\player\SmartPlayer.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Add a skip effect for null URLs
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

# Insert skip effect before the "// Handle Online/Offline Status"
content = content.replace("  // Handle Online/Offline Status", skip_effect + "\n  // Handle Online/Offline Status")

# We need to make sure iframeUrl doesn't crash if currentProvider.url is null
content = content.replace("iframeUrl={currentProvider.url}", 'iframeUrl={currentProvider.url || ""}')

# Also we need to make sure we don't render an iframe with a null src
content = re.sub(r'src=\{currentProvider\.url\}', 'src={currentProvider.url || ""}', content)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated SmartPlayer.tsx to skip null URLs")
