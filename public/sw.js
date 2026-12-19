/* AGROVELYX 2.7 · Service worker
   Guarda só os arquivos do app (telas, estilos, ícones). Dados da granja NÃO passam por aqui:
   ficam no offline.js, criptografados. Chamadas /api/ nunca são guardadas pelo service worker. */
const CACHE='agrovelyx-v270-20261219';
const CORE=['/','/rh','/styles.css','/offline.js','/app.js','/upgrade.js','/v23.js','/v231.js','/v24.js','/v25.js','/v252.js','/v26.js','/rh.js',
 '/manifest.webmanifest','/icons/apple-touch-icon.png','/icons/icon-192.png','/icons/icon-512.png','/icons/icon-maskable-512.png','/icons/favicon-32.png',
 '/agrovelyx-brand-login.png','/agrovelyx-logo.png','/stratechne-st.png','/login-pig-background.png'];
const PAGE=p=>p==='/rh'||p.startsWith('/rh/')?'/rh':'/';
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>Promise.all(CORE.map(u=>fetch(u,{cache:'reload'}).then(r=>{if(r.ok)return c.put(u,r);}).catch(()=>{})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const req=e.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/api/'))return;
  if(req.mode==='navigate'){
    const page=PAGE(u.pathname);
    e.respondWith(fetch(req).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(page,c));}return r;})
      .catch(()=>caches.match(page).then(r=>r||caches.match('/'))));
    return;
  }
  /* arquivos do app: responde do cache na hora e atualiza em segundo plano */
  e.respondWith(caches.match(u.pathname).then(hit=>{
    const net=fetch(req).then(r=>{if(r.ok&&/\.(js|css|png|webmanifest)$/.test(u.pathname)){const c=r.clone();caches.open(CACHE).then(x=>x.put(u.pathname,c));}return r;}).catch(()=>hit||Response.error());
    return hit||net;
  }));
});
