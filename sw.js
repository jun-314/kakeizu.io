/* 電波がなくても開けるようにする。つながるときは必ず新しい方を使うので、更新時にこのファイルを直す必要はない */
const CACHE = "kakeizu-v3";
const CORE = ["./", "index.html", "assets/style.css", "assets/core.js", "assets/app.js", "assets/pages.js", "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png"];
self.addEventListener("install", e=>{ e.waitUntil(caches.open(CACHE).then(c=> c.addAll(CORE.map(u=> new Request(u, { cache:"reload" })))).then(()=> self.skipWaiting())); });
self.addEventListener("activate", e=>{ e.waitUntil(caches.keys().then(k=> Promise.all(k.filter(x=> x.startsWith("kakeizu-") && x !== CACHE).map(x=> caches.delete(x)))).then(()=> self.clients.claim())); });
self.addEventListener("fetch", e=>{
  const u = new URL(e.request.url);
  if(e.request.method !== "GET") return;
  const own = u.origin === location.origin, font = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(!own && !font) return;
  const net = ()=> fetch(e.request, own ? { cache:"no-cache" } : undefined).then(r=>{ if(r.ok || r.type === "opaque"){ const c = r.clone(); e.waitUntil(caches.open(CACHE).then(k=> (own ? k.delete(e.request, { ignoreSearch:true }) : Promise.resolve()).then(()=> k.put(e.request, c)))); } return r; });
  const hit = ()=> caches.match(e.request, { ignoreSearch:own });
  /* 自分のファイルはネット優先、書体は変わらないので手元優先 */
  e.respondWith(font ? hit().then(r=> r || net()) : net().catch(()=> hit().then(r=> r || (e.request.mode === "navigate" ? caches.match("index.html") : Response.error()))));
});
