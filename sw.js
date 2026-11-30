/* Offline support: pages/code always try the network first (so updates show at once),
   pictures, voice and music are kept after first use so they load instantly next time. */
const V='calm-breath-20261130b';
const CORE=['./','index.html','css/app.css?v=20261130b','js/strings.js?v=20261130b','js/orb.js?v=20261130b','js/app.js?v=20261130b',
  'assets/img/logo-white.png','assets/img/scene-dawn.webp','assets/img/scene-day.webp','assets/img/scene-dusk.webp','assets/img/scene-night.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(e.request.headers.get('range'))return;                       // let video range requests go straight to the network
  const asset=u.pathname.includes('/assets/');
  if(asset){
    e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{ if(res.ok&&res.status===200){const cp=res.clone();caches.open(V).then(c=>c.put(e.request,cp))} return res })));
  } else {
    e.respondWith(fetch(e.request).then(res=>{ if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(e.request,cp))} return res }).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));
  }
});
