// Background worker: shows alerts the server pushes (new tasks, messages) even when the app is closed,
// and keeps the number on the home-screen icon. It also keeps the app's own files on the device so it opens fast.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// Opening fast without ever running an old version:
// - index.html is always checked with the server. It names the exact version of every script (?v=<hash>, see tools/stamp.py).
// - A script with that exact version never changes, so it comes straight from the device. It is only kept if its contents
//   really match the hash, so a half-finished publish can't leave a wrong file behind.
// - The database library and fonts are pinned files from elsewhere and are kept the same way.
// No team data is ever kept here.
const APP = 'ss-app-1';
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function keep(cache, req, res, match){
  await cache.put(req, res);
  for (const k of await cache.keys()) if (k.url !== req.url && match(k.url)) await cache.delete(k);   // drop older versions
}
async function versioned(e, r, u){
  const cache = await caches.open(APP), hit = await cache.match(r.url); if (hit) return hit;
  const res = await fetch(r.url, {cache: 'no-cache'}), copy = res.clone();
  if (res.ok) e.waitUntil((async () => {
    const got = hex(await crypto.subtle.digest('SHA-1', await copy.clone().arrayBuffer()));
    if (got.startsWith(u.searchParams.get('v'))) await keep(cache, r, copy, x => x.split('?')[0] === r.url.split('?')[0]);
  })().catch(() => {}));
  return res;
}
async function pinned(e, r){
  const cache = await caches.open(APP), hit = await cache.match(r.url); if (hit) return hit;
  const res = await fetch(r.url, {mode: 'cors', credentials: 'omit'}), copy = res.clone();
  if (res.ok) e.waitUntil(keep(cache, r, copy, x => /supabase-js@/.test(x) && /supabase-js@/.test(r.url)).catch(() => {}));
  return res;
}
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname === 'cdn.jsdelivr.net' || u.hostname === 'fonts.gstatic.com' || u.hostname === 'fonts.googleapis.com'){ e.respondWith(pinned(e, r).catch(() => fetch(r))); return; }
  if (u.origin !== self.location.origin) return;
  if (/^[0-9a-f]{8}$/.test(u.searchParams.get('v') || '')){ e.respondWith(versioned(e, r, u).catch(() => fetch(r))); return; }
  e.respondWith(fetch(r, {cache: 'no-cache'}).catch(() => fetch(r)));
});

// The icon number. The open app sends the true count; each push adds one until the app is opened.
const BADGE = 'ss-badge';
async function getCount(){ try { const r = await (await caches.open(BADGE)).match('count'); return r ? (+(await r.text()) || 0) : 0; } catch(e){ return 0; } }
async function setCount(n){ try { await (await caches.open(BADGE)).put('count', new Response(String(n))); } catch(e){} }
self.addEventListener('message', e => { if (e.data && typeof e.data.ssBadge === 'number') e.waitUntil(setCount(e.data.ssBadge)); });

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch(err){ d = {body: e.data ? e.data.text() : ''}; }
  e.waitUntil((async () => {
    // If the app is open, have it load the new item right away instead of waiting on its live connection.
    const coll = String(d.tag || '').split('-')[0];
    if (coll) { try { (await self.clients.matchAll({type: 'window', includeUncontrolled: true})).forEach(w => w.postMessage({ssRefresh: coll})); } catch(err){} }
    const n = (await getCount()) + 1; await setCount(n);
    try { if (self.navigator.setAppBadge) await self.navigator.setAppBadge(n); } catch(err){}
    // Message alerts show who wrote, never what they wrote, so the text can't be read off a locked phone.
    const isMsg = coll === 'chat' || coll === 'dm';
    await self.registration.showNotification(d.title || 'Supersun Team', {
      body: isMsg ? 'New message. Open the app to read it.' : (d.body || ''), icon: 'icon-192.png', tag: d.tag || undefined, data: {view: d.view || ''}
    });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const view = (e.notification.data && e.notification.data.view) || '';
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(ws => {
    if (ws.length){ const w = ws[0]; if (view) w.postMessage({ssGo: view}); return w.focus(); }
    return self.clients.openWindow('./' + (view ? '?go=' + view : ''));
  }));
});
