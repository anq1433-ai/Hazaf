/* Hazaf offline play — keeps the game and its fonts/scripts on the device */
const CACHE='hazaf-race-v1';
const PRE=["/race.html", "/race-preview.html", "https://fonts.googleapis.com/css2?family=Lalezar&family=Tajawal:wght@500;700;800&family=Baloo+Bhaijaan+2:wght@800&display=swap", "https://www.gstatic.com/firebasejs/10.12.5/firebase-app-compat.js", "https://www.gstatic.com/firebasejs/10.12.5/firebase-database-compat.js", "https://cdnjs.cloudflare.com/ajax/libs/jsQR/1.4.0/jsQR.min.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(PRE.map(u=>c.add(new Request(u,{mode:u.startsWith('http')?'no-cors':'same-origin'})).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('hazaf-')&&k!==CACHE&&k.includes('race')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const LIVE=/supabase\.co|firebasedatabase\.app|firebaseio\.com/;
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=r.url;if(LIVE.test(u))return;
 const page=r.mode==='navigate'||u.startsWith(self.location.origin);
 if(page){e.respondWith(fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match(r.url.split('?')[0]))));return}
 e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res})))});
