const CACHE_PREFIX="changliao-";
self.addEventListener("install",e=>e.waitUntil(self.skipWaiting()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>!k.startsWith(CACHE_PREFIX)).map(k=>caches.delete(k)));
  await self.clients.claim();
  await self.registration.unregister();
  const clients=await self.clients.matchAll({type:"window"});
  clients.forEach(c=>c.navigate(c.url));
})()));
