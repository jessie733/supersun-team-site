// Team chat: one group conversation for everyone on the team list.
// Messages live in the "chat" collection. The database lets each person post only as themselves.
(() => {
  const css = document.createElement('style');
  css.textContent = `
  #chatView{margin-top:14px}
  #chatView .sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
  #chatList{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px;height:min(60vh,560px);overflow-y:auto;display:flex;flex-direction:column;gap:6px}
  .cday{align-self:center;font-size:12px;color:var(--muted);margin:8px 0 2px}
  .cmsg{max-width:78%;align-self:flex-start;display:flex;flex-direction:column;gap:2px}
  .cmsg.me{align-self:flex-end;align-items:flex-end}
  .cmsg .cwho{font-size:12px;color:var(--muted);padding:0 6px}
  .cmsg .bub{background:var(--bg);border:1px solid var(--line);border-radius:14px;padding:8px 12px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.35}
  .cmsg.me .bub{background:var(--navy);color:var(--panel);border-color:var(--navy)}
  .cmsg .meta{font-size:11px;color:var(--muted);padding:0 6px}
  .cmsg .meta button{font-size:11px}
  #chatForm{display:flex;gap:8px;margin-top:10px;align-items:flex-end}
  #chatText{flex:1;font:inherit;padding:10px 12px;border:1px solid var(--line);border-radius:12px;resize:none;min-height:44px;max-height:160px;background:var(--panel);color:var(--ink)}
  #chatSend{min-height:44px}
  #chatPill{position:fixed;left:14px;bottom:14px;z-index:50;border:0;border-radius:22px;padding:10px 16px;font:inherit;font-weight:700;background:var(--navy);color:var(--panel);box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer}
  `;
  document.head.appendChild(css);

  let MSGS = [], known = null, msg = '';
  const readKey = () => 'ssChatRead:' + (ME_ID || 'anon');
  const lastRead = () => localStorage.getItem(readKey()) || '';
  const isChat = () => V.view === 'chat';
  const unread = () => { const r = lastRead(); return MSGS.filter(m => m.by !== ME_ID && (m.at || '') > r); };

  // Nav button and the view itself.
  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'vChat'; btn.textContent = 'Team chat';
  $('vOrg').after(btn);
  const view = document.createElement('div'); view.id = 'chatView'; view.hidden = true;
  view.innerHTML = `<div id="chatList" aria-live="polite"><p class="note">Loading messages...</p></div>
    <form id="chatForm" autocomplete="off"><label class="sr-only" for="chatText">Message</label>
      <textarea id="chatText" rows="1" maxlength="2000" placeholder="Message the team"></textarea>
      <button class="act" type="submit" id="chatSend">Send</button></form>
    <p class="status" id="chatSt"></p>`;
  $('allView').after(view);
  btn.onclick = () => { V.view = 'chat'; saveV(); renderMe(); };

  const baseRenderMe = renderMe;
  renderMe = function(){
    const c = isChat();
    view.hidden = !c; btn.setAttribute('aria-pressed', c);
    if (!c) return baseRenderMe();
    ['vTeam','vGoals','vMe','vOrg','vCash','vAll'].forEach(id => $(id).setAttribute('aria-pressed', false));
    ['meWrap','teamView','goalsView','meView','orgView','cashView','allView'].forEach(id => { $(id).hidden = true; });
    document.querySelector('.vm').style.display = 'none';
    drawList(true); markRead();
  };

  function when(iso){ const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}); }
  function dayOf(iso){ const d = new Date(iso); if (isNaN(d)) return '';
    const t = new Date(); t.setHours(0,0,0,0); const x = new Date(d); x.setHours(0,0,0,0); const diff = Math.round((t - x) / 864e5);
    return diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : d.toLocaleDateString([], {weekday:'short', month:'short', day:'numeric'}); }

  function drawList(toBottom){
    const box = $('chatList'); if (!box) return;
    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    const list = MSGS.slice(-300);
    if (!list.length){ box.innerHTML = '<p class="note">No messages yet. Say hi to the team.</p>'; return; }
    let h = '', lastDay = '', lastBy = '';
    list.forEach(m => {
      const day = dayOf(m.at); if (day !== lastDay){ h += `<div class="cday">${esc(day)}</div>`; lastDay = day; lastBy = ''; }
      const mine = m.by === ME_ID, canDel = mine || EDIT;
      h += `<div class="cmsg${mine ? ' me' : ''}">${!mine && m.by !== lastBy ? `<div class="cwho">${esc(m.byName || 'Teammate')}</div>` : ''}
        <div class="bub">${esc(m.text)}</div>
        <div class="meta">${esc(when(m.at))}${canDel ? ` &middot; <button class="link" type="button" data-chdel="${esc(m.id)}">Delete</button>` : ''}</div></div>`;
      lastBy = m.by;
    });
    box.innerHTML = h;
    if (toBottom || nearBottom) box.scrollTop = box.scrollHeight;
    $('chatSt').textContent = msg;
  }

  function markRead(){
    if (!isChat() || document.hidden || !MSGS.length) { updatePill(); return; }
    const newest = MSGS[MSGS.length - 1].at || '';
    if (newest > lastRead()) localStorage.setItem(readKey(), newest);
    updatePill();
  }
  function updatePill(){
    const n = isChat() ? 0 : unread().length;
    btn.textContent = n ? `Team chat (${n})` : 'Team chat';
    window.ssBadges = {...(window.ssBadges || {}), chat: n}; document.dispatchEvent(new Event('ss:badges'));
    let p = $('chatPill');
    if (!n){ if (p) p.remove(); return; }
    if (!p){ p = document.createElement('button'); p.id = 'chatPill'; p.type = 'button'; p.onclick = () => btn.click(); document.body.appendChild(p); }
    p.textContent = `\u{1F4AC} ${n} new message${n === 1 ? '' : 's'}`;
  }
  function toast(text){ let t = $('ntToast'); if (!t){ t = document.createElement('div'); t.id = 'ntToast'; t.setAttribute('role','status'); document.body.appendChild(t); }
    t.textContent = text; t.hidden = false; clearTimeout(toast.tm); toast.tm = setTimeout(() => { t.hidden = true; }, 6000); }
  async function sysNotify(m){
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const title = (m.byName || 'Teammate') + ' in Team chat', body = String(m.text).slice(0, 180);
    try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg){ await reg.showNotification(title, {body, icon:'icon-192.png', tag:'chat'}); return; } } catch(e){}
    try { new Notification(title, {body, icon:'icon-192.png'}); } catch(e){}
  }

  (async () => {
    const db = await claude.use('db'); if (!db) return;
    db.collection('chat').onSnapshot(s => {
      MSGS = s.docs.map(d => ({id: d.id, ...d.data()})).filter(m => m.text).sort((a, b) => (a.at || '').localeCompare(b.at || ''));
      const ids = MSGS.map(m => m.id);
      if (known === null) known = new Set(ids);
      else {
        const fresh = MSGS.filter(m => !known.has(m.id) && m.by !== ME_ID); ids.forEach(i => known.add(i));
        fresh.forEach(m => { if (!isChat() || document.hidden){ if (!isChat()) toast(`${m.byName || 'Teammate'}: ${m.text}`); sysNotify(m); } });
      }
      if (isChat()) drawList(false);
      markRead();
    }, () => { if (isChat()) $('chatList').innerHTML = '<p class="note">Chat could not load. Check your connection and reopen the app.</p>'; });
  })();
  document.addEventListener('visibilitychange', markRead);

  async function send(){
    const ta = $('chatText'), text = ta.value.trim(); if (!text) return;
    if (!ME_ID){ $('chatSt').textContent = 'Sign in to send messages.'; return; }
    $('chatSend').disabled = true; msg = '';
    try { await DB.collection('chat').add({text, by: ME_ID, byName: myPerson || ME_ID, at: new Date().toISOString()}); ta.value = ''; ta.style.height = ''; }
    catch(e){ msg = 'That message did not send. Try again.'; }
    $('chatSend').disabled = false; $('chatSt').textContent = msg; ta.focus();
  }
  view.addEventListener('submit', e => { e.preventDefault(); send(); });
  view.addEventListener('keydown', e => { if (e.target.id === 'chatText' && e.key === 'Enter' && !e.shiftKey && !e.isComposing){ e.preventDefault(); send(); } });
  view.addEventListener('input', e => { if (e.target.id !== 'chatText') return; const t = e.target; t.style.height = ''; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; });
  view.addEventListener('click', async e => {
    const b = e.target.closest('[data-chdel]'); if (!b) return;
    if (b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'Delete? Tap again'; return; }
    try { await DB.collection('chat').doc(b.dataset.chdel).delete(); } catch(err){ msg = 'Delete did not go through.'; drawList(false); }
  });

  if (isChat()) renderMe();
})();
