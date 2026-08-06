import os
import json
from PIL import Image, ImageDraw

def create_icon(size, filename, is_maskable=False):
    # Create a nice colored diamond placeholder icon
    img = Image.new('RGBA', (size, size), color=(9, 9, 11, 255)) # bg-background
    draw = ImageDraw.Draw(img)
    
    # Draw diamond
    center = size / 2
    radius = size * 0.35
    if is_maskable:
        # Maskable icons need more safe zone padding
        radius = size * 0.25
        
    points = [
        (center, center - radius), # Top
        (center + radius, center), # Right
        (center, center + radius), # Bottom
        (center - radius, center)  # Left
    ]
    draw.polygon(points, fill=(139, 92, 246, 255)) # bg-primary (purple)
    
    img.save(filename)
    print(f"Created {filename}")

def main():
    public_dir = r"c:\hager.move\public"
    
    # 1. Create Icons
    create_icon(192, os.path.join(public_dir, "icon-192x192.png"))
    create_icon(512, os.path.join(public_dir, "icon-512x512.png"))
    create_icon(512, os.path.join(public_dir, "icon-maskable-512x512.png"), True)
    
    # 2. Create manifest.json
    manifest = {
        "name": "Cinema Diamond",
        "short_name": "Diamond",
        "description": "Premium Movie Streaming",
        "start_url": "/",
        "display": "standalone",
        "background_color": "#09090b",
        "theme_color": "#09090b",
        "orientation": "portrait",
        "icons": [
            {
                "src": "/icon-192x192.png",
                "sizes": "192x192",
                "type": "image/png"
            },
            {
                "src": "/icon-512x512.png",
                "sizes": "512x512",
                "type": "image/png"
            },
            {
                "src": "/icon-maskable-512x512.png",
                "sizes": "512x512",
                "type": "image/png",
                "purpose": "maskable"
            }
        ]
    }
    
    with open(os.path.join(public_dir, "manifest.json"), "w") as f:
        json.dump(manifest, f, indent=2)
    print("Created manifest.json")
    
    # 3. Create Basic Service Worker
    sw_content = """
const CACHE_NAME = 'cinema-diamond-v1';
const OFFLINE_URL = '/';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll([
        '/',
        '/manifest.json',
        '/icon-192x192.png',
        '/icon-512x512.png'
      ]);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => {
        return caches.match(OFFLINE_URL);
      })
    );
  } else {
    event.respondWith(
      caches.match(event.request).then((response) => {
        return response || fetch(event.request);
      })
    );
  }
});
"""
    with open(os.path.join(public_dir, "sw.js"), "w") as f:
        f.write(sw_content.strip())
    print("Created sw.js")

if __name__ == "__main__":
    main()
