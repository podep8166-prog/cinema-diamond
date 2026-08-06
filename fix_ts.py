import os

def fix_file(path):
    with open(path, "r", encoding="utf-8") as f:
        content = f.read()
    content = content.replace("error.message", "(error as any).message")
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)

fix_file(r"c:\hager.move\src\lib\omdb.ts")
fix_file(r"c:\hager.move\src\lib\tvmaze.ts")
fix_file(r"c:\hager.move\src\lib\tmdb.ts")

print("Fixed unknown error TS errors")
