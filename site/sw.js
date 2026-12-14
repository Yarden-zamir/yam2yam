/* Offline: precache the page and its data; cache map tiles and fonts as they are used or saved. */
var VERSION = 'yam2yam-c11a254683c9';
var PRECACHE = ["/", "/route.gpx", "/log.js?v=b459c413ca", "/map.js?v=2528a19dd9", "/trip.js?v=9a65a731ab", "/vendor/leaflet.min.js?v=5c9aecfc30", "/vendor/leaflet-rotate.umd.min.js?v=543dab62fe", "/vendor/images/layers.png", "/vendor/images/layers-2x.png", "/manifest.webmanifest", "/icon.svg", "/log/yarden-zamir/", "/maps/east.webp", "/maps/overview.webp", "/maps/west.webp"];
self.addEventListener('install', function (e) {
  /* cache: 'reload' bypasses the browser's HTTP cache, so a new version never precaches a stale file */
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(PRECACHE.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION && k !== 'tiles' && k !== 'fonts' && k !== 'weather' && k !== 'uploads'; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function cacheFirst(cacheName, req) {
  return caches.open(cacheName).then(function (c) {
    return c.match(req, { ignoreVary: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) { if (res && res.ok) c.put(req, res.clone()); return res; });
    });
  });
}
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.hostname.endsWith('tile.opentopomap.org')) { e.respondWith(cacheFirst('tiles', e.request)); return; }
  if (/(^|\.)open-meteo\.com$/.test(url.hostname)) {
    e.respondWith(caches.open('weather').then(function (c) {
      return fetch(e.request).then(function (res) { if (res && res.ok) c.put(e.request, res.clone()); return res; })
        .catch(function () { return c.match(e.request, { ignoreVary: true }).then(function (hit) { return hit || Response.error(); }); });
    }));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') { e.respondWith(cacheFirst('fonts', e.request).catch(function () { return Response.error(); })); return; }
  /* the kitshn Active Site: an upload never changes under its id, so it comes from the cache (a range request of a
     video goes to the network as is); the client, the sign-in, the rows and the keys are per visitor and live, so
     they go straight to the network, as if there were no worker */
  if (url.origin === location.origin && url.pathname.startsWith('/_kitshn/')) {
    if (url.pathname.startsWith('/_kitshn/uploads/') && !e.request.headers.has('range')) e.respondWith(cacheFirst('uploads', e.request));
    return;
  }
  if (url.origin === location.origin) {
    /* the trip log's index and edits change on the page itself: network first, the cache only offline;
       everything else is served from the cache while the network refreshes it for next time */
    var live = /^\/log\/[^/]+\/photos\/[^/]+\.json$/.test(url.pathname);
    e.respondWith(caches.open(VERSION).then(function (c) {
      return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
        var net = fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (res) { if (res && res.ok) c.put(e.request, res.clone()); return res; }).catch(function () { return hit; });
        return live ? net : (hit || net);
      });
    }));
  }
});
