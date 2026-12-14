// Background worker: shows alerts the server pushes (new tasks, messages) even when the app is closed,
// and keeps the number on the home-screen icon. It does not cache the app itself.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// Always check for the newest app files (a quick "has it changed?" check, not a full download),
// so a phone never keeps running an old version after an update.
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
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
