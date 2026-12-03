// Push alerts: lets the server reach this device even when the app is closed.
// When someone turns on alerts, this device registers with the browser's push service and the
// registration is saved in Supabase (table push_subs, readable only by its owner).
// The server function "push" then sends alerts for new tasks and messages (see supabase/20_push.sql).
(() => {
  const KEY = (window.SUPERSUN_CONFIG || {}).vapidPublicKey;
  const supported = () => !!KEY && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const bytes = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); const raw = atob(s + '='.repeat((4 - s.length % 4) % 4)); return Uint8Array.from(raw, c => c.charCodeAt(0)); };
  const savedKey = 'ssPushSaved';

  async function currentSub(){
    const reg = await navigator.serviceWorker.ready;
    return reg.pushManager.getSubscription().then(sub => ({reg, sub}));
  }
  // Register this device and save it. force = the person just tapped "Turn on alerts".
  async function save(force){
    if (!supported() || Notification.permission !== 'granted' || !ME_ID) return false;
    try {
      let {reg, sub} = await currentSub();
      if (!sub) sub = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: bytes(KEY)});
      const j = sub.toJSON(), mark = ME_ID + '|' + j.endpoint;
      if (force || localStorage.getItem(savedKey) !== mark){
        const { error } = await SS.client.from('push_subs').upsert({endpoint: j.endpoint, email: ME_ID, p256dh: j.keys.p256dh, auth: j.keys.auth, device: navigator.userAgent.slice(0, 200)});
        if (error) return false;
        localStorage.setItem(savedKey, mark);
      }
      window.ssPushOn = true;
      return true;
    } catch(e){ return false; }
  }
  // On sign-out: stop alerts for this person on this device.
  async function forget(){
    window.ssPushOn = false; localStorage.removeItem(savedKey);
    if (!supported()) return;
    try {
      const {sub} = await currentSub(); if (!sub) return;
      await SS.client.from('push_subs').delete().eq('endpoint', sub.endpoint);
      await sub.unsubscribe();
    } catch(e){}
  }
  window.ssPushSave = force => save(force);
  window.ssPushForget = forget;

  // Every time the app opens: make sure a device that already allowed alerts is registered.
  (async () => {
    if (!supported()) return;
    await claude.use('db');
    for (let i = 0; i < 40 && !ME_ID; i++) await new Promise(r => setTimeout(r, 250));
    save(false);
  })();
})();
