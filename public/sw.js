// Offline read access: cache app shell and the last good GET responses; never cache or replay writes.
const V='dd-v15';
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(['/','/app.js?v=15','/manifest.webmanifest','/icon.svg'])));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET'||r.url.includes('/api/stream')||r.url.includes('wait='))return;
  e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r)));
});
