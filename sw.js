// Background worker: shows alerts the server pushes (new tasks, messages) even when the app is closed,
// and keeps the number on the home-screen icon. It does not cache the app itself.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// The icon number. The open app sends the true count; each push adds one until the app is opened.
const BADGE = 'ss-badge';
async function getCount(){ try { const r = await (await caches.open(BADGE)).match('count'); return r ? (+(await r.text()) || 0) : 0; } catch(e){ return 0; } }
async function setCount(n){ try { await (await caches.open(BADGE)).put('count', new Response(String(n))); } catch(e){} }
self.addEventListener('message', e => { if (e.data && typeof e.data.ssBadge === 'number') e.waitUntil(setCount(e.data.ssBadge)); });

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch(err){ d = {body: e.data ? e.data.text() : ''}; }
  e.waitUntil((async () => {
    const n = (await getCount()) + 1; await setCount(n);
    try { if (self.navigator.setAppBadge) await self.navigator.setAppBadge(n); } catch(err){}
    await self.registration.showNotification(d.title || 'Supersun Team', {
      body: d.body || '', icon: 'icon-192.png', tag: d.tag || undefined, data: {view: d.view || ''}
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
