// Messages: the whole-team chat plus private direct and group conversations.
// Team messages live in the "chat" collection. Private ones live in "dm": each message lists the
// emails of everyone in its conversation, and the database shows it only to those people.
(() => {
  const css = document.createElement('style');
  css.textContent = `
  #chatView{margin-top:14px}
  #chatView .sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
  .chtop{display:flex;justify-content:flex-end;margin-bottom:10px}
  .chlist{list-style:none;margin:0;padding:0;background:var(--panel);border:1px solid var(--line);border-radius:12px;overflow:hidden}
  .chlist li+li{border-top:1px solid var(--line)}
  .chrow{all:unset;box-sizing:border-box;width:100%;display:flex;gap:12px;align-items:center;padding:12px 14px;cursor:pointer}
  .chrow:hover{background:var(--bg)} .chrow:focus-visible{outline:2px solid var(--navy);outline-offset:-2px}
  .chav{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--navy);color:var(--panel);font-weight:700;font-size:16px}
  .chav.grp{background:var(--sun);color:var(--navy)}
  .chmain{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
  .chmain b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .chsnip{font-size:13px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .chrow.unread .chsnip{color:var(--ink);font-weight:600}
  .chside{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:4px;font-size:12px;color:var(--muted)}
  .chbdg{background:var(--bad,#c62828);color:#fff;border-radius:10px;min-width:20px;padding:1px 6px;text-align:center;font-weight:700;font-size:12px}
  .chbar{display:flex;align-items:center;gap:10px;margin-bottom:10px;min-width:0}
  .chbar button{flex:none}
  .chtitle{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .chwho2{font-size:12.5px;color:var(--muted);margin:-6px 0 10px}
  .chpick{display:flex;flex-direction:column;background:var(--panel);border:1px solid var(--line);border-radius:12px;overflow:hidden;margin:10px 0 12px}
  .chpick label{display:flex;gap:12px;align-items:center;padding:11px 14px;cursor:pointer;font-weight:600}
  .chpick label+label{border-top:1px solid var(--line)}
  .chpick input{width:20px;height:20px;accent-color:var(--navy)}
  #chatList{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px;height:min(58vh,560px);overflow-y:auto;display:flex;flex-direction:column;gap:6px}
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
  #chatSend{min-height:44px} #chStart:disabled{opacity:.45;cursor:default}
  #chatPill{position:fixed;left:14px;bottom:14px;z-index:50;border:0;border-radius:22px;padding:10px 16px;font:inherit;font-weight:700;background:var(--navy);color:var(--panel);box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer}
  `;
  document.head.appendChild(css);

  const TEAMKEY = 'team';
  let TEAMMSG = [], DMS = [], PEOPLE = [], known = null, msg = '';
  let cur = null;            // null = conversation list, 'new' = picking people, 'team' or a conversation key
  const pending = {};        // conversations started but with no messages yet: key -> member emails

  const isChat = () => V.view === 'chat';
  const keyOf = members => [...new Set(members.map(e => String(e).toLowerCase()))].sort().join(',');
  const membersOf = key => key === TEAMKEY ? [] : key.split(',');
  const nameOf = email => { const p = PEOPLE.find(x => x.email === email); return p ? p.person : String(email).split('@')[0]; };
  const others = key => membersOf(key).filter(e => e !== ME_ID);
  function titleOf(key){
    if (key === TEAMKEY) return 'Whole team';
    const n = others(key).map(nameOf);
    return n.length <= 1 ? (n[0] || 'Just you') : n.slice(0, -1).join(', ') + ' & ' + n[n.length - 1];
  }
  const msgsIn = key => key === TEAMKEY ? TEAMMSG : DMS.filter(m => m.key === key);
  const readKey = key => 'ssChatRead:' + (ME_ID || 'anon') + (key === TEAMKEY ? '' : ':' + key);
  const lastRead = key => localStorage.getItem(readKey(key)) || '';
  const unreadIn = key => { const r = lastRead(key); return msgsIn(key).filter(m => m.by !== ME_ID && (m.at || '') > r).length; };
  function threads(){
    const keys = new Set([...DMS.map(m => m.key), ...Object.keys(pending)]);
    const list = [...keys].map(k => { const ms = msgsIn(k); return {key: k, last: ms[ms.length - 1] || null}; });
    list.sort((a, b) => ((b.last && b.last.at) || '9').localeCompare((a.last && a.last.at) || '9'));
    const ms = TEAMMSG; return [{key: TEAMKEY, last: ms[ms.length - 1] || null}, ...list];
  }
  const totalUnread = () => threads().reduce((n, t) => n + (isChat() && cur === t.key ? 0 : unreadIn(t.key)), 0);

  // Old nav button (hidden under the new tab bar) and the view itself.
  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'vChat'; btn.textContent = 'Messages';
  $('vOrg').after(btn);
  const view = document.createElement('div'); view.id = 'chatView'; view.hidden = true;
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
    draw(true);
  };

  function when(iso){ const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}); }
  function dayOf(iso){ const d = new Date(iso); if (isNaN(d)) return '';
    const t = new Date(); t.setHours(0,0,0,0); const x = new Date(d); x.setHours(0,0,0,0); const diff = Math.round((t - x) / 864e5);
    return diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : d.toLocaleDateString([], {weekday:'short', month:'short', day:'numeric'}); }
  const shortWhen = iso => dayOf(iso) === 'Today' ? when(iso) : dayOf(iso);

  // ---------------------------------------------------------------- screens
  let shown = '';   // which screen's frame is on the page, so a new message does not wipe what you are typing
  function draw(toBottom){
    if (!isChat()) return;
    if (cur === null) return drawInbox();
    if (cur === 'new') return drawPicker();
    if (shown !== 'thread:' + cur) drawThreadFrame();
    drawList(toBottom); markRead();
  }
  function drawInbox(){
    shown = 'inbox';
    const rows = threads().map(t => {
      const n = unreadIn(t.key), o = others(t.key), grp = t.key === TEAMKEY || o.length > 1;
      const av = t.key === TEAMKEY ? '&#128101;' : o.length > 1 ? o.length + 1 : esc(nameOf(o[0] || '?')[0] || '?');
      const snip = t.last ? (t.last.by === ME_ID ? 'You' : (t.last.byName || nameOf(t.last.by)).split(' ')[0]) + ': ' + t.last.text : (t.key === TEAMKEY ? 'Everyone on the team' : 'No messages yet');
      return `<li><button type="button" class="chrow${n ? ' unread' : ''}" data-open="${esc(t.key)}">
        <span class="chav${grp ? ' grp' : ''}" aria-hidden="true">${av}</span>
        <span class="chmain"><b>${esc(titleOf(t.key))}</b><span class="chsnip">${esc(snip)}</span></span>
        <span class="chside">${t.last ? esc(shortWhen(t.last.at)) : ''}${n ? `<span class="chbdg" aria-label="${n} unread">${n > 9 ? '9+' : n}</span>` : ''}</span></button></li>`;
    }).join('');
    view.innerHTML = `<div class="chtop"><button class="act" type="button" id="chNew">+ New message</button></div><ul class="chlist">${rows}</ul>`;
    updateBadge();
  }
  let picked = new Set();
  function drawPicker(){
    shown = 'new';
    const list = PEOPLE.filter(p => p.email !== ME_ID);
    view.innerHTML = `<div class="chbar"><button class="ghost" type="button" id="chBack">&larr; Messages</button></div>
      <h3 style="margin:0">New message</h3>
      <p class="note">Pick one person for a private message, or more than one for a group chat. Only the people you pick will see it.</p>
      <div class="chpick" role="group" aria-label="People">${list.length ? list.map(p => `<label><input type="checkbox" value="${esc(p.email)}"${picked.has(p.email) ? ' checked' : ''}>
        <span class="chav" aria-hidden="true">${esc((p.person || '?')[0])}</span>${esc(p.person)}</label>`).join('') : '<p class="note" style="padding:12px">Loading the team list...</p>'}</div>
      <button class="act" type="button" id="chStart"${picked.size ? '' : ' disabled'}>${startLabel()}</button>`;
  }
  const startLabel = () => picked.size > 1 ? `Start group chat (${picked.size + 1} people)` : 'Start chat';
  function drawThreadFrame(){
    shown = 'thread:' + cur;
    const o = others(cur);
    view.innerHTML = `<div class="chbar"><button class="ghost" type="button" id="chBack">&larr; Messages</button><span class="chtitle">${esc(titleOf(cur))}</span></div>
      ${cur === TEAMKEY ? '<div class="chwho2">Everyone on the team sees these messages.</div>' : `<div class="chwho2">Private: only ${o.length > 1 ? 'you, ' + esc(titleOf(cur)) : 'you and ' + esc(titleOf(cur))} can see this.</div>`}
      <div id="chatList" aria-live="polite"></div>
      <form id="chatForm" autocomplete="off"><label class="sr-only" for="chatText">Message</label>
        <textarea id="chatText" rows="1" maxlength="2000" placeholder="Message ${esc(cur === TEAMKEY ? 'the team' : titleOf(cur))}"></textarea>
        <button class="act" type="submit" id="chatSend">Send</button></form>
      <p class="status" id="chatSt"></p>`;
  }
  function drawList(toBottom){
    const box = $('chatList'); if (!box) return;
    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    const list = msgsIn(cur).slice(-300);
    if (!list.length){ box.innerHTML = `<p class="note">No messages yet. ${cur === TEAMKEY ? 'Say hi to the team.' : 'Send the first one.'}</p>`; $('chatSt').textContent = msg; return; }
    const group = cur !== TEAMKEY && others(cur).length < 2 ? false : true;
    let h = '', lastDay = '', lastBy = '';
    list.forEach(m => {
      const day = dayOf(m.at); if (day !== lastDay){ h += `<div class="cday">${esc(day)}</div>`; lastDay = day; lastBy = ''; }
      const mine = m.by === ME_ID, canDel = mine || (EDIT && cur === TEAMKEY);
      h += `<div class="cmsg${mine ? ' me' : ''}">${group && !mine && m.by !== lastBy ? `<div class="cwho">${esc(m.byName || nameOf(m.by))}</div>` : ''}
        <div class="bub">${esc(m.text)}</div>
        <div class="meta">${esc(when(m.at))}${canDel ? ` &middot; <button class="link" type="button" data-chdel="${esc(m.id)}">Delete</button>` : ''}</div></div>`;
      lastBy = m.by;
    });
    box.innerHTML = h;
    if (toBottom || nearBottom) box.scrollTop = box.scrollHeight;
    $('chatSt').textContent = msg;
  }

  function open(key, push){
    cur = key; msg = ''; shown = '';
    if (push !== false) history.pushState({ssChat: key}, '');
    draw(true); window.scrollTo(0, 0);
    if (key !== null && key !== 'new'){ const t = $('chatText'); if (t && matchMedia('(min-width:900px)').matches) t.focus(); }
  }
  function back(){ if (history.state && history.state.ssChat) history.back(); else open(null, false); }
  window.addEventListener('popstate', e => { if (!isChat()) return; const k = (e.state && e.state.ssChat) || null; if (k !== cur) open(k, false); });
  // Tapping the Messages tab always goes back to the conversation list.
  document.addEventListener('click', e => { if (e.target.closest('[data-tab="msgs"]')){ cur = null; shown = ''; } }, true);

  view.addEventListener('click', async e => {
    const o = e.target.closest('[data-open]'); if (o) return open(o.dataset.open);
    if (e.target.closest('#chNew')){ picked = new Set(); return open('new'); }
    if (e.target.closest('#chBack')) return back();
    if (e.target.closest('#chStart')){
      if (!picked.size) return;
      const key = keyOf([ME_ID, ...picked]);
      if (!msgsIn(key).length) pending[key] = membersOf(key);
      cur = key; shown = ''; history.replaceState({ssChat: key}, ''); draw(true);
      const t = $('chatText'); if (t) t.focus(); return;
    }
    const b = e.target.closest('[data-chdel]'); if (!b) return;
    if (b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'Delete? Tap again'; return; }
    try { await DB.collection(cur === TEAMKEY ? 'chat' : 'dm').doc(b.dataset.chdel).delete(); } catch(err){ msg = 'Delete did not go through.'; drawList(false); }
  });
  view.addEventListener('change', e => {
    if (e.target.type !== 'checkbox') return;
    e.target.checked ? picked.add(e.target.value) : picked.delete(e.target.value);
    const s = $('chStart'); s.disabled = !picked.size; s.textContent = startLabel();
  });

  // ---------------------------------------------------------------- unread + alerts
  function markRead(){
    if (isChat() && cur && cur !== 'new' && !document.hidden){
      const ms = msgsIn(cur), newest = ms.length ? ms[ms.length - 1].at || '' : '';
      if (newest > lastRead(cur)) localStorage.setItem(readKey(cur), newest);
    }
    updateBadge();
  }
  function updateBadge(){
    const n = totalUnread();
    btn.textContent = n ? `Messages (${n})` : 'Messages';
    window.ssBadges = {...(window.ssBadges || {}), chat: n}; document.dispatchEvent(new Event('ss:badges'));
    let p = $('chatPill');
    if (!n || isChat()){ if (p) p.remove(); return; }
    if (!p){ p = document.createElement('button'); p.id = 'chatPill'; p.type = 'button'; p.onclick = () => { cur = null; btn.click(); }; document.body.appendChild(p); }
    p.textContent = `\u{1F4AC} ${n} new message${n === 1 ? '' : 's'}`;
  }
  function toast(text){ let t = $('ntToast'); if (!t){ t = document.createElement('div'); t.id = 'ntToast'; t.setAttribute('role','status'); document.body.appendChild(t); }
    t.textContent = text; t.hidden = false; clearTimeout(toast.tm); toast.tm = setTimeout(() => { t.hidden = true; }, 6000); }
  async function sysNotify(title, text){
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const body = String(text).slice(0, 180);
    try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg){ await reg.showNotification(title, {body, icon:'icon-192.png', tag:'chat'}); return; } } catch(e){}
    try { new Notification(title, {body, icon:'icon-192.png'}); } catch(e){}
  }
  function announce(all){
    const ids = all.map(m => m.uid);
    if (known === null){ known = new Set(ids); return; }
    const fresh = all.filter(m => !known.has(m.uid) && m.by !== ME_ID); ids.forEach(i => known.add(i));
    fresh.forEach(m => {
      const here = isChat() && cur === m.key;
      if (here && !document.hidden) return;
      const who = m.byName || nameOf(m.by), where = m.key === TEAMKEY ? ' in Team chat' : others(m.key).length > 1 ? ' in ' + titleOf(m.key) : '';
      if (!here) toast(`${who}${where}: ${m.text}`);
      sysNotify(who + (where || ' (private)'), m.text);
    });
  }

  // ---------------------------------------------------------------- data
  let gotTeam = false, gotDm = false;
  function changed(){
    if (!gotTeam || !gotDm) return;
    Object.keys(pending).forEach(k => { if (DMS.some(m => m.key === k)) delete pending[k]; });
    announce([...TEAMMSG, ...DMS]);
    if (isChat()) draw(false); else updateBadge();
  }
  const byTime = (a, b) => (a.at || '').localeCompare(b.at || '');
  (async () => {
    const db = await claude.use('db'); if (!db) return;
    try { const r = await SS.client.rpc('team_people'); PEOPLE = (r && r.data) || []; } catch(e){}
    db.collection('chat').onSnapshot(s => {
      TEAMMSG = s.docs.map(d => ({id: d.id, uid: 'c:' + d.id, key: TEAMKEY, ...d.data()})).filter(m => m.text).sort(byTime);
      gotTeam = true; changed();
    }, () => { gotTeam = true; if (isChat() && $('chatList')) $('chatList').innerHTML = '<p class="note">Messages could not load. Check your connection and reopen the app.</p>'; });
    db.collection('dm').onSnapshot(s => {
      DMS = s.docs.map(d => { const x = d.data(); return {id: d.id, uid: 'd:' + d.id, ...x, key: keyOf(x.members || [])}; })
        .filter(m => m.text && (m.members || []).includes(ME_ID)).sort(byTime);
      gotDm = true; changed();
    }, () => { gotDm = true; changed(); });
    if (isChat()) draw(true);
  })();
  document.addEventListener('visibilitychange', markRead);

  async function send(){
    const ta = $('chatText'), text = ta.value.trim(); if (!text || !cur) return;
    if (!ME_ID){ $('chatSt').textContent = 'Sign in to send messages.'; return; }
    $('chatSend').disabled = true; msg = '';
    const base = {text, by: ME_ID, byName: myPerson || ME_ID, at: new Date().toISOString()};
    try {
      if (cur === TEAMKEY) await DB.collection('chat').add(base);
      else await DB.collection('dm').add({...base, members: membersOf(cur)});
      ta.value = ''; ta.style.height = '';
    } catch(e){ msg = 'That message did not send. Try again.'; }
    $('chatSend').disabled = false; $('chatSt').textContent = msg; ta.focus();
  }
  view.addEventListener('submit', e => { e.preventDefault(); send(); });
  view.addEventListener('keydown', e => { if (e.target.id === 'chatText' && e.key === 'Enter' && !e.shiftKey && !e.isComposing){ e.preventDefault(); send(); } });
  view.addEventListener('input', e => { if (e.target.id !== 'chatText') return; const t = e.target; t.style.height = ''; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; });

  if (isChat()) renderMe();
})();
