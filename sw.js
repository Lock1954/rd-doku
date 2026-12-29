// Offline-Speicher für RD Doku. Bei jedem Update die Versionsnummer erhöhen.
const CACHE="rd-doku-1.8.6";
const FILES=["./","index.html","manifest.webmanifest","apple-touch-icon.png","icon-192.png","icon-512.png","icon-maskable-512.png",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"];
// PDFs im selben Ordner (falls vorhanden) gleich mit für offline speichern
const PDFS=["kompendium.pdf","GemKompRD2026.pdf","Kompendium.pdf","begleitheft.pdf","Begleitheft-Medikamente 2026.pdf","Begleitheft-Medikamente-2026.pdf","Begleitheft.pdf"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all([...FILES,...PDFS].map(f=>c.add(f).catch(()=>{})))));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))));self.clients.claim()});
// Erst Netz (für Updates). Antwortet es nach 3 s nicht, aus dem Speicher; das Netz aktualisiert ihn weiter
const WAIT=3000;
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const cached=()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==="navigate"?caches.match("index.html"):undefined));
  const net=fetch(e.request).then(async r=>{if(r.ok||r.type==="opaque"){const copy=r.clone();const c=await caches.open(CACHE);await c.put(e.request,copy).catch(()=>{})}return r});
  e.waitUntil(net.catch(()=>{}));
  e.respondWith(new Promise((res,rej)=>{
    let done=false; const give=r=>{if(!done){done=true;res(r)}};
    const timer=setTimeout(()=>cached().then(r=>{if(r)give(r)}),WAIT);
    net.then(r=>{clearTimeout(timer);give(r)}).catch(err=>{clearTimeout(timer);cached().then(r=>{if(r)give(r);else if(!done){done=true;rej(err)}})});
  }));
});
