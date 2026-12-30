const CACHE='law-study-offline-v7';
const root=new URL('./',self.registration.scope).href;
const cachedClients=new Set();
function markCached(response,id){if(id){if(cachedClients.size>=128)cachedClients.delete(cachedClients.values().next().value);cachedClients.add(id)}const h=new Headers(response.headers);h.append('Server-Timing','law-cached');return new Response(response.body,{status:response.status,statusText:response.statusText,headers:h})}
self.addEventListener('message',event=>{if(event.data==='law-cache-status-v1'&&event.ports[0])event.ports[0].postMessage({cached:!!event.source&&cachedClients.has(event.source.id)})});
async function isStudyPage(response){
 if(!response.ok||!(response.headers.get('content-type')||'').toLowerCase().includes('text/html'))return false;
 try{
  const html=await response.clone().text();
  return html.includes('<meta name="law-study-app" content="v1">')
   &&html.includes('const data=')&&html.includes('const numberedQuiz=')
   &&/<\/script>\s*<\/html>\s*$/i.test(html);
 }catch{return false}
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const response=await fetch(root,{cache:'reload'});
 if(!await isStudyPage(response))throw new Error('Invalid study page');
 const cache=await caches.open(CACHE);
 await cache.put(root,response.clone());
 await cache.put(new URL('index.html',root).href,response.clone());
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('law-study-offline-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||event.request.mode!=='navigate'||!event.request.url.startsWith(root))return;
 const clientId=event.resultingClientId||event.clientId;
 if(clientId)cachedClients.delete(clientId);
 event.respondWith((async()=>{
  try{
   const controller=new AbortController();
   const timer=setTimeout(()=>controller.abort(),4000);
   let response,valid;
   try{response=await fetch(event.request,{signal:controller.signal,cache:'no-store'});valid=await isStudyPage(response);}finally{clearTimeout(timer)}
   if(response.ok&&valid){try{const cache=await caches.open(CACHE);await cache.put(root,response.clone());}catch{}return response}
   if(response.ok||response.status>=500){const cached=await caches.match(root);if(cached)return markCached(cached,clientId);if(response.ok)return new Response('页面内容不完整或无效，且没有可用缓存。请检查网络后重试。',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}
   return response;
  }catch{
   const cached=await caches.match(root);if(cached)return markCached(cached,clientId);
   return new Response('暂时无法加载页面且没有可用缓存，请检查网络后重试。',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }
 })());
});
