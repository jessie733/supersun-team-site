// Minimal service worker: lets the app show "new task" alerts on phones. It does not cache anything.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(ws => ws.length ? ws[0].focus() : self.clients.openWindow('./')));
});
