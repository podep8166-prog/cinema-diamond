import * as fs from 'fs';
import * as path from 'path';

const publicDir = path.join(process.cwd(), 'public');

// A simple 1x1 purple pixel PNG in base64
const base64Png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mM0sLj/HwAElQJRA6GvpwAAAABJRU5ErkJggg==';

fs.writeFileSync(path.join(publicDir, 'icon-192x192.png'), Buffer.from(base64Png, 'base64'));
fs.writeFileSync(path.join(publicDir, 'icon-512x512.png'), Buffer.from(base64Png, 'base64'));
fs.writeFileSync(path.join(publicDir, 'icon-maskable-512x512.png'), Buffer.from(base64Png, 'base64'));

const manifest = {
  name: "Cinema Diamond",
  short_name: "Diamond",
  description: "Premium Movie Streaming",
  start_url: "/",
  display: "standalone",
  background_color: "#09090b",
  theme_color: "#09090b",
  orientation: "portrait",
  icons: [
    { src: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
    { src: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
    { src: "/icon-maskable-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
  ]
};

fs.writeFileSync(path.join(publicDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

const swContent = `
const CACHE_NAME = 'cinema-diamond-v1';
const OFFLINE_URL = '/';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(['/', '/manifest.json']);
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
  }
});
`;
fs.writeFileSync(path.join(publicDir, 'sw.js'), swContent.trim());

console.log("PWA Assets Generated via Node");
