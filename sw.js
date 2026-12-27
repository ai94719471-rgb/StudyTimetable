const CACHE='studytime-v2.1.1';
const FILES=['./','index.html','style.css?v=0211','core.js?v=0211','plan.js?v=0211','app.js?v=0211','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(FILES.map(p=>new Request(p,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('studytime-')&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==location.origin)return;
  const allowed=FILES.some(p=>new URL(p,self.registration.scope).pathname===url.pathname);
  if(!allowed)return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const response=await fetch(e.request,{cache:'no-cache'});
      if(response.ok){await cache.put(e.request,response.clone());return response}
      return await cache.match(e.request,{ignoreSearch:true})||response;
    }catch(err){return await cache.match(e.request,{ignoreSearch:true})||Response.error()}
  })());
});
