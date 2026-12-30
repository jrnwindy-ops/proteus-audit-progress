// Time splits page only (scope /timesplits, which covers the address with and without .html).
// HTML: network first, so a new version always wins. Icons and fonts: cache first.
// Everything else, including every Supabase call, goes straight to the network.
const CACHE = 'timesplits-v1';
const FONTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('timesplits-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

async function keep(key, res) {
  if (res.ok || res.type === 'opaque') (await caches.open(CACHE)).put(key, res.clone());
  return res;
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (e.request.mode === 'navigate') {
    // Stored without the query or hash, so a sign-in link is never cached.
    e.respondWith(fetch(e.request).then(r => keep(url.pathname, r)).catch(async () => (await caches.match(url.pathname)) || Response.error()));
  } else if (FONTS.includes(url.hostname) || (url.origin === location.origin && url.pathname.startsWith('/icons/'))) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => keep(e.request, r))));
  }
});
