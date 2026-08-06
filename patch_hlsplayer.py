import os

path = r"c:\hager.move\src\components\player\HlsPlayer.tsx"

with open(path, "r", encoding="utf-8") as f:
    content = f.read()

# Import FailureReason
content = content.replace("import { logger } from \"@/lib/logger\";", "import { logger } from \"@/lib/logger\";\nimport { FailureReason } from \"@/lib/analyticsService\";")

# Change onError signature
content = content.replace("onError?: () => void;", "onError?: (reason: FailureReason) => void;")

# Update onError calls
content = content.replace("if (onError) onError();", "if (onError) onError(\"HTTP_404\");")
content = content.replace("logger.fatal(\"HlsPlayer\", `Unrecoverable error ${data.type}. Switching providers.`);\n              hls.destroy();\n              if (onError) onError(\"HTTP_404\");", "logger.fatal(\"HlsPlayer\", `Unrecoverable error ${data.type}. Switching providers.`);\n              hls.destroy();\n              if (onError) onError(\"INVALID_MANIFEST\");")

with open(path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated HlsPlayer.tsx")
