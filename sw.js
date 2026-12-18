// Only cache this game's own release. Keep other apps on the same Pages origin intact.
const prefix='astral-chronicle-';
const version=prefix+'0.8.1-public1';
const files=['./','index.html','world.js?v=081p1','chronicle.js?v=081p1','assets/courts.webp','assets/caravans.webp','engine.js?v=081p1','game.js?v=081p1','style.css?v=081p1',
  'duel.js?v=081p1','peer.js?v=081p1','voyage.js?v=081p1','harbor.css?v=081p1','assets/gate.webp','assets/port.webp','assets/knight.webp',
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
  if(url.origin===self.location.origin && /\/workshop\.(html|js|css)$/.test(url.pathname)){
    e.respondWith(new Response('Not found',{status:404,headers:{'Content-Type':'text/plain'}}));return;
  }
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
