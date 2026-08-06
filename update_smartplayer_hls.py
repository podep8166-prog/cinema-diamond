import re

file_path = r"c:\hager.move\src\components\player\SmartPlayer.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Add import
content = content.replace(
    'import PlayerDebugPanel from "./PlayerDebugPanel";',
    'import PlayerDebugPanel from "./PlayerDebugPanel";\nimport HlsPlayer from "./HlsPlayer";'
)

# Replace iframe with conditional
old_iframe = """        <iframe
          key={`${iframeKey}-${season}-${episode}`}
          src={currentProvider.url}
          className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ${isLoading ? "opacity-0" : "opacity-100"}`}
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          title={`Streaming — ${currentProvider.providerName}`}
          onLoad={handleIframeLoad}
          onError={() => attemptNextProvider(false)}
        />"""

new_iframe = """        {currentProvider.isDirect ? (
          <div className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ${isLoading ? "opacity-0" : "opacity-100"}`}>
            <HlsPlayer 
              src={currentProvider.url} 
              subtitles={currentProvider.subtitles}
              onLoad={handleIframeLoad} 
              onError={() => attemptNextProvider(false)} 
            />
          </div>
        ) : (
          <iframe
            key={`${iframeKey}-${season}-${episode}`}
            src={currentProvider.url}
            className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ${isLoading ? "opacity-0" : "opacity-100"}`}
            allowFullScreen
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            title={`Streaming — ${currentProvider.providerName}`}
            onLoad={handleIframeLoad}
            onError={() => attemptNextProvider(false)}
          />
        )}"""

content = content.replace(old_iframe, new_iframe)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated SmartPlayer with HLS successfully")
