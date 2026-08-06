import os

path = r"c:\hager.move\src\components\player\SmartPlayer.tsx"

with open(path, "r", encoding="utf-8") as f:
    content = f.read()

# Import FailureReason
content = content.replace("import { saveWatchHistory, getHistoryEntry } from \"@/lib/history\";", "import { saveWatchHistory, getHistoryEntry } from \"@/lib/history\";\nimport { FailureReason } from \"@/lib/analyticsService\";")

# Change attemptNextProvider signature
content = content.replace("const attemptNextProvider = useCallback((reason: string) => {", "const attemptNextProvider = useCallback((reason: FailureReason) => {")

# Check calls to attemptNextProvider
content = content.replace("attemptNextProvider(\"URL_NULL_OR_OFFLINE\")", "attemptNextProvider(\"PROVIDER_OFFLINE\")")

with open(path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated SmartPlayer.tsx")
