import os
import subprocess
import time

REGISTRY_PATH = r"c:\hager.move\src\lib\providerRegistry.ts"
TEST_SCRIPT = r"c:\hager.move\test-pipeline.js"

with open(REGISTRY_PATH, "r", encoding="utf-8") as f:
    original = f.read()

# Introduce a simulated failure
failed_content = original.replace('if (!db) return null;', 'if (!db) return null;\n  throw new Error("Simulated Firestore Outage!");')

with open(REGISTRY_PATH, "w", encoding="utf-8") as f:
    f.write(failed_content)

print("--- SIMULATING FIRESTORE OUTAGE ---")
# Give Next.js compiler a second to reload if running, but we are running tsx manually
result = subprocess.run(["npx", "tsx", TEST_SCRIPT], capture_output=True, text=True, cwd=r"c:\hager.move")
print(result.stdout)
if result.stderr:
    print("STDERR:", result.stderr)

# Revert
with open(REGISTRY_PATH, "w", encoding="utf-8") as f:
    f.write(original)
print("--- FIRESTORE REVERTED ---")
