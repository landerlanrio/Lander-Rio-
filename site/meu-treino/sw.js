/* Escopo de registro restrito a /meu-treino/. Troca de versão somente após fechar a versão anterior. */
'use strict';
const prefix='lr-meutreino-static-';
const cacheName=prefix+'5c400a3d9c6c2c10';
const here=self.registration.scope;
const files=['./','app.css','app.js','motion-model.js','motion.js','motion.css','stats.js','stats.css','session.js','session.css',
 'summary.js','summary.css','icone-192.png','icone-180.png','icone-512.png','app.webmanifest',
 '/assets/home/dm-sans-variable-latin.woff2','/assets/lander-training-engine-v18.js',
 '/assets/training-640-v20.webp','/assets/flagship-nutrition-v25.webp'];
const allowed=new Set(files.map(path=>new URL(path,here).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll([...allowed].map(url=>new Request(url,{cache:'reload',redirect:'error'})));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  url.hash="";
  if(url.origin!==self.location.origin||url.search)return;
  const key=url.href===here+'index.html'?here:url.href;
  if(!allowed.has(key))return;
  event.respondWith(caches.open(cacheName).then(cache=>cache.match(key)).then(hit=>hit||fetch(event.request)));
});
