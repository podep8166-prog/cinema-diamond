import re

def add_firebase_timeout(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Find the getDoc call
    if "await getDoc(docRef);" in content:
        replacement = """
    // Timeout wrapper for getDoc to prevent infinite hanging
    const docSnap = await Promise.race([
      getDoc(docRef),
      new Promise<any>((_, reject) => setTimeout(() => reject(new Error("Firebase getDoc timeout")), 5000))
    ]);
        """
        content = content.replace("const docSnap = await getDoc(docRef);", replacement.strip())
        
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"Patched {filepath}")

add_firebase_timeout("src/lib/metadataResolver.ts")
