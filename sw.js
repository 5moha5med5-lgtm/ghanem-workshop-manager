// Cache only public application assets. Never cache authenticated API responses.
const CACHE='ghanem-workshop-independent-v1', ROOT=new URL('./',self.location.href).href;
const ASSETS=['./','./index.html','./auth.js','./config.js','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'].map(p=>new URL(p,ROOT).href);
self.addEventListener('install', e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('ghanem-workshop-independent-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!ASSETS.includes(e.request.url))return;e.respondWith((async()=>{try{const r=await fetch(e.request);if(r.ok){const c=await caches.open(CACHE);await c.put(e.request,r.clone())}return r}catch{return await caches.match(e.request)||new Response('Offline',{status:503})}})())});
