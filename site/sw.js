// Prima la rete, poi la copia: l'app si apre anche senza connessione.
const C='diario-18',F=['./','index.html','stile.css','dati.js','logica.js','figurine.js','premi.js','viaggio.js','telecomando.js','lotta.js','font/lilita.woff2','app.js','font/bricolage.woff2','manifest.webmanifest','icona-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin||/\/(installa|internet)\//.test(e.request.url))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
