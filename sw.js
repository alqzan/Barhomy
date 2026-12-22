const cacheName = 'barhomy-'+self.registration.scope+'-3'
const files=['./','./index.html','./manifest.webmanifest','./assets/logo.svg','./assets/awake.png','./assets/sleep.png','./assets/text.woff2','./assets/icon-192.png','./assets/icon-512.png','./assets/icon-180.png','./src/care.css','./src/care.js','./src/vaccines.css','./src/vaccines.js','./src/journal.js','./src/main.js','./src/main.css','./src/icons.js','./src/waiting.js','./src/sync.js']
const urls=new Set(files.map(file=>new URL(file,self.registration.scope).href))
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files.map(file=>new Request(file,{cache:'reload'}))))))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('barhomy-'+self.registration.scope+'-')&&key!==cacheName)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!urls.has(req.url))return
 event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(req))||fetch(req)))
})
