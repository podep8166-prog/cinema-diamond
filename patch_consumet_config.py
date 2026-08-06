import re

file_path = r"c:\hager.move\src\lib\consumet.ts"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

old_func = r"export async function fetchConsumetStream\(tmdbId: string, type: \"movie\" \| \"tv\" \| \"anime\", season\?: number, episode\?: number\): Promise<ConsumetStreamResult \| null> \{\n  for \(const backend of backends\) \{"

new_func = """export async function fetchConsumetStream(tmdbId: string, type: "movie" | "tv" | "anime", season?: number, episode?: number): Promise<ConsumetStreamResult | null> {
  if (backends.length === 0) {
    logger.error("Configuration", "CONSUMET_API_URL is missing. Internal direct streams are disabled.");
    return null;
  }
  for (const backend of backends) {"""

content = re.sub(old_func, new_func, content)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated consumet.ts to report configuration error")
