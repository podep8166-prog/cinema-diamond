import re
import sys

file_path = r"c:\hager.move\src\components\player\SmartPlayer.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Imports
content = content.replace(
    'import { providers } from "@/lib/providers";',
    'import { resolveStreamingSources, ResolvedStream } from "@/lib/streamingResolver";'
)

# 2. Add state and effect for resolving streams
state_replacement = """  const [user, setUser] = useState<any>(null);

  const [sortedProviders, setSortedProviders] = useState<ResolvedStream[]>([]);
  const [isResolving, setIsResolving] = useState(true);

  useEffect(() => {
    let mounted = true;
    setIsResolving(true);
    
    resolveStreamingSources(tmdbId, type, season, episode).then(data => {
      if (!mounted) return;
      if (data && data.streams && data.streams.length > 0) {
        setSortedProviders(data.streams);
      } else {
        setSortedProviders([]);
        setHasExhaustedAll(true);
      }
      setIsResolving(false);
    }).catch(err => {
      console.error(err);
      if (mounted) {
        setSortedProviders([]);
        setHasExhaustedAll(true);
        setIsResolving(false);
      }
    });

    return () => { mounted = false; };
  }, [tmdbId, type, season, episode]);"""

content = re.sub(
    r'  const \[user, setUser\] = useState<any>\(null\);\s*useEffect\(\(\) => {\s*const unsub = onAuthStateChanged\(auth, setUser\);\s*return \(\) => unsub\(\);\s*}, \[\]\);',
    state_replacement + '\n\n  useEffect(() => {\n    const unsub = onAuthStateChanged(auth, setUser);\n    return () => unsub();\n  }, []);',
    content
)

# 3. Remove original sortedProviders
content = re.sub(
    r'  // ── 1\. Provider Initialization & Static Order ──\s*// The UI MUST NEVER sort this list dynamically to guarantee hydration matches\.\s*// HealthManager determines initial selection below, but button order is fixed\.\s*const sortedProviders = providers;',
    '  // ── 1. Provider Initialization & Static Order ──\n  // Resolved via streamingResolver',
    content
)

# 4. nextProviderUrl
content = content.replace(
    'const nextProviderUrl = nextProvider ? (type === "movie" ? nextProvider.movieUrl(tmdbId) : nextProvider.tvUrl(tmdbId, season, episode)) : null;',
    'const nextProviderUrl = nextProvider ? nextProvider.url : null;'
)

# 5. LocalStorage UseEffect update
localstorage_effect = r'  useEffect\(\(\) => \{\s*try \{\s*const savedTheater = localStorage\.getItem\("cd_player_theater"\);'
new_localstorage = """  useEffect(() => {
    if (isResolving || sortedProviders.length === 0) return;
    try {
      const savedTheater = localStorage.getItem("cd_player_theater");"""
content = re.sub(localstorage_effect, new_localstorage, content)

content = content.replace(
    'bestIdx = providers.findIndex(p => p.id === cachedId);',
    'bestIdx = sortedProviders.findIndex(p => p.providerId === cachedId);'
)

content = content.replace(
    'providers.forEach((p, i) => {',
    'sortedProviders.forEach((p, i) => {'
)

content = content.replace(
    'const score = providerHealthManager.getReliabilityScore(p.id);',
    'const score = providerHealthManager.getReliabilityScore(p.providerId);'
)

# 6. Change properties in the rest of the file
content = content.replace('currentProvider.id', 'currentProvider.providerId')
content = content.replace('currentProvider.name', 'currentProvider.providerName')
content = content.replace('p.id', 'p.providerId')
content = content.replace('p.name', 'p.providerName')

content = re.sub(
    r'src=\{type === "movie" \? currentProvider\.movieUrl\(tmdbId\) : currentProvider\.tvUrl\(tmdbId, season, episode\)\}',
    'src={currentProvider.url}',
    content
)

content = re.sub(
    r'iframeUrl=\{type === "movie" \? currentProvider\.movieUrl\(tmdbId\) : currentProvider\.tvUrl\(tmdbId, season, episode\)\}',
    'iframeUrl={currentProvider.url}',
    content
)

content = content.replace(
    'if (!currentProvider) return null;',
    'if (isResolving) {\n    return <div className="w-full aspect-video bg-black/50 rounded-2xl animate-pulse flex items-center justify-center border border-white/5 shadow-2xl">\n      <Loader2 className="w-8 h-8 text-primary animate-spin" />\n      <span className="ml-3 text-silver font-medium text-sm">Resolving Streams...</span>\n    </div>;\n  }\n  if (!currentProvider) return null;'
)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated successfully")
