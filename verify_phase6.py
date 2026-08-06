import urllib.request
import json
import time

tests = [
    {"type": "movie", "id": 157336, "name": "Interstellar"},
    {"type": "movie", "id": 27205, "name": "Inception"},
    {"type": "movie", "id": 155, "name": "The Dark Knight"},
    
    {"type": "tv", "id": 1399, "name": "Game of Thrones", "s": 1, "e": 1},
    {"type": "tv", "id": 66732, "name": "Stranger Things", "s": 1, "e": 1},
    {"type": "tv", "id": 1396, "name": "Breaking Bad", "s": 1, "e": 1},
    
    {"type": "anime", "id": 31911, "name": "Naruto", "s": 1, "e": 1},
    {"type": "anime", "id": 1429, "name": "Attack on Titan", "s": 1, "e": 1},
    {"type": "anime", "id": 13916, "name": "Death Note", "s": 1, "e": 1},
    
    {"type": "tv", "id": 210865, "name": "Yali Capkini (Turkish)", "s": 1, "e": 1},
    {"type": "tv", "id": 104272, "name": "Sen Cal Kapimi (Turkish)", "s": 1, "e": 1},
    {"type": "tv", "id": 64164, "name": "Kara Sevda (Turkish)", "s": 1, "e": 1},
    
    {"type": "tv", "id": 93405, "name": "Squid Game (KDrama)", "s": 1, "e": 1},
    {"type": "tv", "id": 114461, "name": "Crash Landing on You (KDrama)", "s": 1, "e": 1},
    {"type": "tv", "id": 120562, "name": "Vincenzo (KDrama)", "s": 1, "e": 1},
]

print("Running Phase 6 Verification Suite...")
for t in tests:
    url = f"http://localhost:3000/api/test-resolver?id={t['id']}&type={t['type']}"
    if 's' in t:
        url += f"&season={t['s']}&episode={t['e']}"
    
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode())
            print(f"[{t['name']}] -> Success: {data.get('success')} | Detected Type: {data.get('resolvedType')} | StreamCount: {data.get('streamCount')}")
    except Exception as e:
        print(f"[{t['name']}] -> ERROR: {e}")
    time.sleep(0.5)

print("Verification complete.")
