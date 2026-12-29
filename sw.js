/* Maricota Mini Festa — service worker simples.
   Páginas: rede primeiro (atualiza sozinho), cópia guardada se estiver sem internet.
   Arquivos do app, fontes e bibliotecas: cópia guardada primeiro.
   Ao mudar ícones, firebase.js ou pwa.js, trocar VERSAO_SW. */
const VERSAO_SW = 'maricota-5';
const BASE = ['/', '/index.html', '/firebase.js', '/firebase-config.js', '/pwa.js', '/logo.jpg', '/manifest.webmanifest',
  '/icones/icon-192.png', '/icones/icon-512.png', '/icones/icon-maskable-512.png', '/icones/apple-touch-icon.png', '/icones/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO_SW).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO_SW && k !== 'maricota-catalogo').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (/^\/catalogo(\.html)?$/.test(u.pathname)) return; // página pública: sempre da rede
  if (r.mode === 'navigate' || (u.origin === location.origin && (u.pathname === '/' || u.pathname === '/index.html'))) {
    e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(VERSAO_SW).then(k => k.put('/index.html', c)); return res; })
      .catch(() => caches.match('/index.html')));
    return;
  }
  const guardar = u.origin === location.origin || /fonts\.(googleapis|gstatic)\.com|www\.gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com/.test(u.host + u.pathname);
  if (!guardar) return;
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
    if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(VERSAO_SW).then(k => k.put(r, c)); }
    return res;
  })));
});
