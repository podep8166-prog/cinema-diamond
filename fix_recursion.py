import os

def fix_recursion(filepath):
    if not os.path.exists(filepath):
        return
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # The broken line is:
    # const response = await fetchWithTimeout(url, { ...options, signal: controller.signal });
    # We must change it to:
    # const response = await fetch(url, { ...options, signal: controller.signal });
    
    broken_line = "const response = await fetchWithTimeout(url, { ...options, signal: controller.signal });"
    fixed_line = "const response = await fetch(url, { ...options, signal: controller.signal });"
    
    if broken_line in content:
        content = content.replace(broken_line, fixed_line)
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Fixed recursion in {filepath}")
    else:
        print(f"No recursion found in {filepath}")

fix_recursion("src/lib/tmdb.ts")
fix_recursion("src/lib/consumet.ts")
fix_recursion("src/lib/omdb.ts")
fix_recursion("src/lib/tvmaze.ts")
