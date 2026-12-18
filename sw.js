// Only cache this game's own release. Keep other apps on the same Pages origin intact.
const prefix='astral-chronicle-';
const version=prefix+'0.7.0';
const files=['./','index.html','chronicle.js?v=070','engine.js?v=070','game.js?v=070','style.css?v=070',
  'duel.js?v=070','peer.js?v=070','voyage.js?v=070','harbor.css?v=070','assets/gate.webp','assets/port.webp','assets/knight.webp',
  'assets/cards.webp','assets/empires.webp','assets/conflux.webp','assets/arcana.webp','assets/legends.webp','assets/sky.webp','manifest.webmanifest','sigil.svg'];
const urls=files.map(f=>new URL(f,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(version);
  await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET')return;
  if(req.mode==='navigate')url.search='';
  if(!urls.includes(url.href))return;
  e.respondWith((async()=>{
    const cache=await caches.open(version);
    const hit=await cache.match(url.href);
    if(req.mode!=='navigate' && hit)return hit;
    try {
      const response=await fetch(req);
      return response.ok?response:hit||response;
    }catch(err){if(hit)return hit;throw err;}
  })());
});
