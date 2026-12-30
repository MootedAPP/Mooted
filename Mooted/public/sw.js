const CACHE='mooted-offline-v9',ASSETS='mooted-assets-v1',ASSET_LIMIT=60;
// Built files never change under the same name, so once downloaded they open straight from the device.
const isAsset=request=>{if(request.method!=='GET'||request.headers.has('range'))return false;const url=new URL(request.url);return url.origin===self.location.origin&&/^\/assets\/[^/]+-[\w-]{8}\.(?:js|css|woff2?|png|webp|svg)$/.test(url.pathname)};
async function asset(event){
  const cache=await caches.open(ASSETS).catch(()=>null),saved=await cache?.match(event.request);
  if(saved)return saved;
  const response=await fetch(event.request);
  if(cache&&response.ok&&response.type==='basic'){const copy=response.clone();event.waitUntil(cache.put(event.request,copy).then(()=>cache.keys()).then(keys=>Promise.all(keys.slice(0,Math.max(0,keys.length-ASSET_LIMIT)).map(key=>cache.delete(key)))).catch(()=>{}))}
  return response;
}
async function page(event){try{return await event.preloadResponse||await fetch(event.request)}catch{return caches.match('/offline.html')}}
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(['/offline.html','/offline.js','/pwa-192.png','/mooted-home-icon-192.png'])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',event=>{event.waitUntil(Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('mooted-offline-')&&key!==CACHE).map(key=>caches.delete(key)))),self.clients.claim(),self.registration.navigationPreload?.enable().catch(()=>{})]))});
// Chats, account data and API responses always use the network.
// The offline page's own script and image fall back to the cache too (the CSP forbids inline scripts).
self.addEventListener('fetch',event=>{if(event.request.mode==='navigate'&&event.request.method==='GET')event.respondWith(page(event));else if(isAsset(event.request))event.respondWith(asset(event));else if(event.request.method==='GET'&&['/offline.js','/pwa-192.png'].includes(new URL(event.request.url).pathname)&&new URL(event.request.url).origin===location.origin)event.respondWith(fetch(event.request).catch(()=>caches.match(event.request)))});

self.addEventListener('push',event=>{
  let data={}
  try{data=event.data?.json()||{}}catch{}
  // With Mooted closed nothing counts what is waiting, so its icon gets a plain dot until it is opened.
  event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(open=>open.length?undefined:self.navigator.setAppBadge?.()).catch(()=>{}));
  const tag=typeof data.tag==='string'&&data.tag?data.tag:undefined;
  event.waitUntil(self.registration.showNotification(data.title||'Mooted',{
    body:data.body||'You have new activity.',
    icon:data.icon?.startsWith('/')&&!data.icon.startsWith('//')?data.icon:'/mooted-home-icon-192.png',
    // Android's status bar uses only the shape of this image; without it the icon there is a plain Chrome or bell symbol.
    badge:'/mooted-notification-badge.png',
    timestamp:Date.now(),
    ...(tag?{tag,renotify:true}:{}),
    ...(data.silent===true?{silent:true}:{}),
    data:{url:data.url},
  }));
});
// Asks a page to open a chat. Only a running Mooted app answers; the docs, the website and a page still loading do not.
const askToOpen=(client,url)=>new Promise(resolve=>{
  const channel=new MessageChannel(),timer=setTimeout(()=>resolve(false),1000);
  channel.port1.onmessage=()=>{clearTimeout(timer);resolve(true)};
  client.postMessage({type:'mooted-open-push',url:url.pathname+url.search},[channel.port2]);
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const url=new URL(event.notification.data?.url||'/channels/@me',self.location.origin);
    if(url.origin!==self.location.origin||!url.pathname.startsWith('/channels/'))return;
    const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const pages=clients.filter(item=>new URL(item.url).origin===url.origin),client=pages.find(item=>new URL(item.url).pathname.startsWith('/channels/'))||pages[0];
    if(!client)return self.clients.openWindow(url.href);
    // Let the open app switch to the conversation without reloading everything. If nothing answers, load it there.
    await client.focus().catch(()=>{});
    if(!await askToOpen(client,url))await client.navigate(url.href).catch(()=>self.clients.openWindow(url.href));
  })());
});
// The push service can rotate an endpoint. Re-subscribe and hand the new subscription to the server so alerts keep arriving.
self.addEventListener('pushsubscriptionchange',event=>{
  event.waitUntil((async()=>{
    const key=event.oldSubscription?.options?.applicationServerKey;
    if(!key)return;
    const subscription=await self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
    await fetch('/api/mobile-push',{method:'PUT',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify(subscription)});
  })().catch(()=>{}));
});
