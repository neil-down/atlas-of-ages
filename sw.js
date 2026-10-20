/* Atlas of Ages — service worker (v1.0 real-assets PWA).
 *
 * Static site, no build step: precache the app shell (index + css + js
 * + manifest + icons + vendored CC0 audio/voice/bible) with per-file catch
 * so an optional-file miss never fails install. Navigations are
 * network-first (fresh story on reconnect) with cached-index/offline
 * fallback; versioned assets use stale-while-revalidate so repeat visits
 * stay instant but refresh.
 *
 * Vendored (CC0/PD, offline): Kenney/OpenGameArt SFX (8 OGG, CC0),
 * Edge-TTS voice MP3s (free, no key, build-time), free.bible WEB
 * chapters (8 JSON, public domain), Kenney art sprites + UI icons (CC0),
 * original-tongue word studies (words.js, PD glosses).
 */
const CACHE_VERSION = 'v8';
const CACHE_NAME = `atlas-of-ages-${CACHE_VERSION}`;
const OFFLINE_URL = './offline.html';

const PRECACHE_URLS = [
  './',
  './index.html',
  './offline.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './css/style.css',
  './js/content.js',
  './js/engine.js',
  './js/game.js',
  './atlas-fx.js',
  './atlas-music.js',
  './assets/lang/words.js',
  './assets/vendor/audio/click.ogg',
  './assets/vendor/audio/pickup.ogg',
  './assets/vendor/audio/codex.ogg',
  './assets/vendor/audio/swing.ogg',
  './assets/vendor/audio/hit.ogg',
  './assets/vendor/audio/quest.ogg',
  './assets/vendor/audio/portal.ogg',
  './assets/vendor/audio/wrong.ogg',
  './assets/vendor/audio/step1.ogg',
  './assets/vendor/audio/step2.ogg',
  './assets/vendor/voice/chronicler.mp3',
  './assets/vendor/voice/keeper.mp3',
  './assets/bible/genesis-1.json',
  './assets/bible/exodus-14.json',
  './assets/bible/psalms-23.json',
  './assets/bible/john-1.json',
  './assets/bible/john-3.json',
  './assets/bible/romans-1.json',
  './assets/bible/ephesians-2.json',
  './assets/bible/hebrews-11.json',
  './assets/vendor/art/glow.png',
  './assets/vendor/art/slash.png',
  './assets/vendor/art/star.png',
  './assets/vendor/icons/trophy.png',
  './assets/vendor/icons/star.png',
  './assets/vendor/icons/music-on.png',
  './assets/vendor/icons/music-off.png',
  './assets/vendor/icons/audio-on.png',
  './assets/vendor/icons/audio-off.png',
  './assets/vendor/icons/gear.png',
  './assets/vendor/icons/check.png',
  './assets/vendor/icons/map.png',
  './assets/vendor/icons/close.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        PRECACHE_URLS.map((url) => cache.add(url).catch(() => {}))
      ).then(() => self.skipWaiting())
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  let parsed;
  try {
    parsed = new URL(request.url);
  } catch (e) {
    return;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', clone));
          }
          return response;
        })
        .catch(() =>
          caches.match('./index.html').then((cached) => cached || caches.match(OFFLINE_URL))
        )
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => {
          if (cached) return cached;
          const accept = request.headers.get('accept') || '';
          if (accept.includes('text/html')) return caches.match(OFFLINE_URL);
        });
      return cached || network;
    })
  );
});
