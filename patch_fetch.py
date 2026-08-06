import re
import os

TIMEOUT_MS = 8000

def add_fetch_timeouts(filepath):
    if not os.path.exists(filepath):
        return
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # We want to replace standard fetch calls with AbortSignal fetch calls
    # Example: fetch(url, { ... }) -> fetch(url, { ..., signal: AbortSignal.timeout(8000) })
    # We will do this via a wrapper function.
    
    # Inject wrapper at the top after imports
    wrapper = f"""
// --- Auto-injected Timeout Wrapper ---
async function fetchWithTimeout(url, options = {{}}) {{
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), {TIMEOUT_MS});
  try {{
    const response = await fetch(url, {{ ...options, signal: controller.signal }});
    clearTimeout(id);
    return response;
  }} catch (error) {{
    clearTimeout(id);
    throw error;
  }}
}}
// -------------------------------------
"""
    if "fetchWithTimeout" not in content:
        # Find the last import
        import_end = 0
        for m in re.finditer(r'^import .*?;?$', content, re.MULTILINE):
            import_end = m.end()
        
        content = content[:import_end] + "\n" + wrapper + content[import_end:]
        
        # Replace fetch with fetchWithTimeout (excluding the wrapper itself and any inner native fetch)
        # We only want to replace standalone fetch calls.
        
        # A simple string replacement could break things if we aren't careful, so we regex:
        # Avoid replacing `fetch(` inside the wrapper:
        content = re.sub(r'(?<!await )fetch\(url, \{ \.\.\.options', r'NATIVE_FETCH(url, { ...options', content)
        content = re.sub(r'\bfetch\(', 'fetchWithTimeout(', content)
        content = content.replace('NATIVE_FETCH(url, { ...options', 'fetch(url, { ...options')

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"Patched {filepath}")

add_fetch_timeouts("src/lib/tmdb.ts")
add_fetch_timeouts("src/lib/consumet.ts")
add_fetch_timeouts("src/lib/omdb.ts")
add_fetch_timeouts("src/lib/tvmaze.ts")
