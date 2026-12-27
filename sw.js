const CACHE='law-study-offline-v3';
const root=new URL('./',self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([root,new URL('index.html',root).href])).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('law-study-offline-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||event.request.mode!=='navigate'||!event.request.url.startsWith(root))return;
 event.respondWith((async()=>{
  try{
   const controller=new AbortController();
   const timer=setTimeout(()=>controller.abort(),4000);
   let response;
   try{response=await fetch(event.request,{signal:controller.signal,cache:'no-store'});}finally{clearTimeout(timer)}
   if(response.status>=500){const cached=await caches.match(root);if(cached)return cached;}
   if(response.ok){try{const cache=await caches.open(CACHE);await cache.put(root,response.clone());}catch{}}
   return response;
  }catch{
   return await caches.match(root)||new Response('当前离线且尚无可用缓存，请联网后重试。',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }
 })());
});
