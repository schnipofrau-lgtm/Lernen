// Service Worker: hält die App offline verfügbar.
// Bei Änderungen an der App VERSION erhöhen, damit Handys die neue Fassung laden.
const VERSION = 'vokabeln-v10';

const GRUNDDATEIEN = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './js/app.js',
  './js/daten.js',
  './js/effekte.js',
  './js/ocr.js',
  './js/ki.js',
  './js/textimport.js',
  './js/pruefen.js',
  './js/tiere.js',
  './icons/icon-192.png',
  './fonts/fredoka-latin-500-normal.woff2',
  './fonts/fredoka-latin-600-normal.woff2',
  './fonts/nunito-latin-400-normal.woff2',
  './fonts/nunito-latin-600-normal.woff2',
  './fonts/nunito-latin-700-normal.woff2',
  './fonts/nunito-latin-800-normal.woff2',
  '../../shared/tiere/tiere.json'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(c => c.addAll(GRUNDDATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(namen => Promise.all(namen.filter(n => n !== VERSION).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Erst online versuchen (damit Updates ankommen), sonst aus dem Speicher.
// Große Dateien (Texterkennung, Bilder) kommen direkt aus dem Speicher.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const gross = /\/vendor\/|\/shared\/tiere\/.*\.webp$|\/fonts\//.test(req.url);
  if (gross) {
    event.respondWith(
      caches.match(req).then(treffer => treffer || fetch(req).then(antwort => {
        if (antwort.ok) {
          const kopie = antwort.clone();
          caches.open(VERSION).then(c => c.put(req, kopie));
        }
        return antwort;
      }))
    );
    return;
  }
  event.respondWith(
    fetch(req, { cache: 'no-cache' }).then(antwort => {
      if (antwort.ok) {
        const kopie = antwort.clone();
        caches.open(VERSION).then(c => c.put(req, kopie));
      }
      return antwort;
    }).catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
