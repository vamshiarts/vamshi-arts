/* Vamshi Arts - service worker.
   Keeps the app opening offline. The page itself is fetched from the network first, so a new
   version you upload shows up the next time the app is opened with signal. */
const VERSION = 'va-app-v10';       // change this number when you upload a new version
const LIBS = 'va-libs-v1';         // PDF / Word / font libraries (kept between versions)
const CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e=>{
  e.waitUntil(caches.open(VERSION).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', e=>{
  e.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(k=>k!==VERSION && k!==LIBS).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});
self.addEventListener('fetch', e=>{
  const req = e.request;
  if(req.method!=='GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin===self.location.origin;

  // the app page: network first, fall back to the saved copy when offline
  if(req.mode==='navigate' || (sameOrigin && (url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')))){
    e.respondWith(
      fetch(req).then(res=>{
        if(res && res.ok){ const copy = res.clone(); caches.open(VERSION).then(c=>c.put('./index.html', copy)); }
        return res;
      }).catch(()=>caches.match('./index.html'))
    );
    return;
  }
  // everything else (icons, PDF/Word libraries, fonts): saved copy first, saved after the first download
  e.respondWith(
    caches.match(req).then(hit=>{
      if(hit) return hit;
      return fetch(req).then(res=>{
        if(res && (res.ok || res.type==='opaque')){
          const copy = res.clone();
          caches.open(sameOrigin ? VERSION : LIBS).then(c=>c.put(req, copy));
        }
        return res;
      });
    })
  );
});
