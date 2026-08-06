import re

file_path = r"c:\hager.move\src\lib\consumet.ts"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

old_backends = """const backends: ConsumetBackend[] = [
  new ConsumetBackend(process.env.CONSUMET_API_URL || "https://consumet-api-clone.vercel.app", "Primary"),
  new ConsumetBackend(process.env.CONSUMET_API_URL_BACKUP || "https://api.consumet.org", "Backup"),
];"""

new_backends = """const backends: ConsumetBackend[] = [];
if (process.env.CONSUMET_API_URL) {
  backends.push(new ConsumetBackend(process.env.CONSUMET_API_URL, "Primary"));
}
if (process.env.CONSUMET_API_URL_BACKUP) {
  backends.push(new ConsumetBackend(process.env.CONSUMET_API_URL_BACKUP, "Backup"));
}"""

content = content.replace(old_backends, new_backends)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated consumet.ts to strictly remove hardcoded URLs")
