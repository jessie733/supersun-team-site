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
  #chatSend{min-height:44px;touch-action:manipulation} #chatSend:disabled{opacity:.55;cursor:default}
  .chmic{padding:0;font:inherit} .chmic[aria-pressed=true]{background:var(--bad);border-color:var(--bad);color:#fff;animation:chmic 1.6s ease-in-out infinite}
  @keyframes chmic{50%{opacity:.65}} @media (prefers-reduced-motion:reduce){.chmic[aria-pressed=true]{animation:none}}
  @media (max-width:899px){#chatForm .chmic{display:none}}
  #chStart:disabled{opacity:.45;cursor:default}
  .chclip{flex:none;width:44px;height:44px;border-radius:12px;border:1px solid var(--line);background:var(--panel);display:grid;place-items:center;cursor:pointer;color:var(--navy)}
  .chclip:focus-within{outline:2px solid var(--navy)} .chclip input{position:absolute;width:1px;height:1px;opacity:0}
  .chclip svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  #chFiles{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px} #chFiles:empty{display:none}
  .chchip{display:flex;align-items:center;gap:6px;background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:4px 6px 4px 12px;font-size:13px;max-width:100%}
  .chchip span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:200px}
  .chchip button{border:0;background:none;font-size:18px;line-height:1;cursor:pointer;color:var(--muted);padding:2px 6px}
  .cmsg .att{display:block;margin-top:2px}
  .cmsg img.chimg{display:block;max-width:min(260px,100%);height:auto;max-height:320px;border-radius:12px;border:1px solid var(--line);background:var(--bg);object-fit:cover}
  .cmsg .chvid{display:flex;flex-direction:column;gap:3px;max-width:min(320px,100%)}
  .cmsg .chvid video{display:block;width:100%;max-height:420px;border-radius:12px;border:1px solid var(--line);background:#000}
  .cmsg .chvload{width:240px;height:135px;border-radius:12px;background:var(--bg);border:1px solid var(--line);display:grid;place-items:center;color:var(--muted);font-size:13px}
  .cmsg .chvname{font-size:12px;color:var(--muted);padding:0 4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .cmsg.me .chvid{align-self:flex-end}
  .cmsg .chfile{display:flex;align-items:center;gap:8px;background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:8px 12px;color:var(--ink);text-decoration:none;max-width:260px}
  .cmsg .chfile b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600} .cmsg .chfile small{color:var(--muted);flex:none}
  .cmsg.me .bub+.att,.cmsg .att+.bub{margin-top:4px}
  .creacts{display:flex;flex-wrap:wrap;gap:4px;padding:0 2px}
  .cmsg.me .creacts{justify-content:flex-end}
  .creact{font:inherit;font-size:13px;line-height:1;border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:14px;padding:4px 8px;cursor:pointer;min-height:28px}
  .creact.rxme{border-color:var(--navy);background:var(--bg);font-weight:700}
  .cpick{display:flex;gap:2px;background:var(--panel);border:1px solid var(--line);border-radius:22px;padding:3px 6px;box-shadow:0 2px 10px rgba(0,0,0,.12)}
  .cpick button{font-size:22px;line-height:1;border:0;background:none;cursor:pointer;padding:6px;border-radius:50%;min-width:40px;min-height:40px}
  .cpick button:hover,.cpick button:focus-visible{background:var(--bg)}
  #chatPill{position:fixed;left:14px;bottom:14px;z-index:50;border:0;border-radius:22px;padding:10px 16px;font:inherit;font-weight:700;background:var(--navy);color:var(--panel);box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer}
  `;
  document.head.appendChild(css);

  const TEAMKEY = 'team';
  let TEAMMSG = [], DMS = [], PEOPLE = [], known = null, msg = '';
  let cur = null;            // null = conversation list, 'new' = picking people, 'team' or a conversation key
  const pending = {};        // conversations started but with no messages yet: key -> member emails
  let FILES = [];            // files picked for the next message
  const drafts = {};         // half-typed messages, kept per conversation while the app is open
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  // Reactions: the database keeps them on the message as reacts = {like: [emails], ...} (see supabase/22_reactions.sql).
  const RX = [['like','\u{1F44D}','Like'],['love','\u2764\uFE0F','Love'],['haha','\u{1F602}','Haha'],['wow','\u{1F62E}','Wow'],['party','\u{1F389}','Celebrate'],['thanks','\u{1F64F}','Thanks']];
  let pickFor = null;        // message id whose reaction picker is open

  // ---------------------------------------------------------------- attachments
  const BUCKET = 'attachments', MAXB = 50 * 1024 * 1024;
  const OKTYPES = ['image/jpeg','image/png','image/gif','image/webp','image/heic','image/heif','application/pdf','text/plain','text/csv',
    'application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation','video/mp4','video/quicktime'];
  const ACCEPT = 'image/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,video/mp4,video/quicktime';
  const EXT = {doc:'application/msword', docx:OKTYPES[10], xls:OKTYPES[11], xlsx:OKTYPES[12], ppt:OKTYPES[13], pptx:OKTYPES[14], csv:'text/csv', txt:'text/plain', heic:'image/heic', pdf:'application/pdf', mov:'video/quicktime', mp4:'video/mp4'};
  const typeOf = f => f.type || EXT[(f.name.split('.').pop() || '').toLowerCase()] || '';
  const isImg = t => /^image\/(jpeg|png|gif|webp)$/.test(t || '');
  const sizeTxt = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const fileIcon = t => /pdf/.test(t) ? '&#128196;' : /sheet|excel|csv/.test(t) ? '&#128202;' : /video/.test(t) ? '&#127909;' : /image/.test(t) ? '&#128247;' : '&#128206;';
  const URLS = {};           // path -> {url, until}
  const hasUrl = p => URLS[p] && URLS[p].until > Date.now();
  // A photo already on screen keeps the same address for most of an hour, so the phone reuses its copy instead of downloading it again.
  const SHOWN = {}, retried = {};
  const picUrl = p => SHOWN[p] && SHOWN[p].until > Date.now() ? SHOWN[p].url : '';
  async function signUrls(paths){
    const need = [...new Set(paths)].filter(p => p && !hasUrl(p)); if (!need.length) return false;
    try {
      const { data } = await SS.client.storage.from(BUCKET).createSignedUrls(need, 900);
      (data || []).forEach(r => { if (r && r.signedUrl && !r.error) { URLS[r.path] = {url: r.signedUrl, until: Date.now() + 12 * 60000}; if (!picUrl(r.path)) SHOWN[r.path] = {url: r.signedUrl, until: Date.now() + 50 * 60000}; } });
      return true;
    } catch(e){ return false; }
  }
  // Big phone photos are shrunk before upload: faster on cell data and easier on the storage allowance.
  async function prepare(f){
    const t = typeOf(f);
    if (/^image\/(jpeg|png|webp|heic|heif)$/.test(t)){
      try {
        const bm = await createImageBitmap(f), s = Math.min(1, 1800 / Math.max(bm.width, bm.height));
        const w = Math.round(bm.width * s), h = Math.round(bm.height * s);
        if (s === 1 && f.size < 700000 && t !== 'image/heic' && t !== 'image/heif') return {blob: f, type: t, name: f.name, w, h};
        const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bm, 0, 0, w, h);
        const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82));
        if (blob) return {blob, type: 'image/jpeg', name: f.name.replace(/\.[^.]+$/, '') + '.jpg', w, h};
      } catch(e){}
    }
    return {blob: f, type: t, name: f.name};
  }
  async function myUid(){ try { const { data } = await SS.client.auth.getSession(); return data && data.session && data.session.user && data.session.user.id; } catch(e){ return null; } }
  window.ssFiles = {prepare, myUid, signUrls, typeOf, MAXB, BUCKET, url: p => hasUrl(p) ? URLS[p].url : ''};   // field reports (reports.js) send photos the same way
  window.ssUnsent = () => FILES.length > 0 || Object.values(drafts).some(t => String(t || '').trim());   // so an automatic update never loses a draft
  function addFiles(list){
    let bad = '';
    [...list].forEach(f => {
      const t = typeOf(f);
      if (!OKTYPES.includes(t)) bad = `"${f.name}" can't be sent. Photos, PDFs, Word, Excel, PowerPoint, text files and short videos work.`;
      else if (f.size > MAXB) bad = `"${f.name}" is ${sizeTxt(f.size)}. Files can be up to 50 MB.`;
      else if (FILES.length < 10) FILES.push(f);
    });
    msg = bad; drawFiles(); $('chatSt').textContent = msg;
  }
  function drawFiles(){
    const box = $('chFiles'); if (!box) return;
    box.innerHTML = FILES.map((f, i) => `<span class="chchip"><span>${fileIcon(typeOf(f))} ${esc(f.name)}</span><button type="button" data-unfile="${i}" aria-label="Remove ${esc(f.name)}">&times;</button></span>`).join('');
  }
  function attHtml(m){
    const f = m.file; if (!f || !f.path) return '';
    const u = hasUrl(f.path) ? URLS[f.path].url : '';
    if (isImg(f.type)) return `<a class="att" ${u ? `href="${esc(u)}"` : ''} target="_blank" rel="noopener" data-att="${esc(f.path)}"><img class="chimg" data-pic="${esc(f.path)}"${f.w && f.h ? ` loading="lazy" width="${+f.w}" height="${+f.h}"` : ''} ${picUrl(f.path) ? `src="${esc(picUrl(f.path))}"` : ''} alt="${esc(f.name || 'Photo')}"></a>`;
    // Videos play right in the conversation (iPhone and computer). The file link underneath still saves it.
    if (/^video\//.test(f.type || '')) return `<div class="att chvid">${u ? `<video controls playsinline preload="metadata" src="${esc(u)}#t=0.1" aria-label="${esc(f.name || 'Video')}"></video>` : '<div class="chvload">Loading video\u2026</div>'}
      <a class="chvname" ${u ? `href="${esc(u)}"` : ''} target="_blank" rel="noopener" data-att="${esc(f.path)}">${esc(f.name || 'Video')}${f.size ? ' &middot; ' + sizeTxt(f.size) : ''}</a></div>`;
    return `<a class="att chfile" ${u ? `href="${esc(u)}"` : ''} target="_blank" rel="noopener" data-att="${esc(f.path)}"><span aria-hidden="true">${fileIcon(f.type)}</span><b>${esc(f.name || 'File')}</b><small>${f.size ? sizeTxt(f.size) : ''}</small></a>`;
  }
  const preview = m => m.text || (m.file ? (isImg(m.file.type) ? '\u{1F4F7} Photo' : /^video\//.test(m.file.type || '') ? '\u{1F3A5} Video' : '\u{1F4CE} ' + (m.file.name || 'File')) : '');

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
      const snip = t.last ? (t.last.by === ME_ID ? 'You' : (t.last.byName || nameOf(t.last.by)).split(' ')[0]) + ': ' + preview(t.last) : (t.key === TEAMKEY ? 'Everyone on the team' : 'No messages yet');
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
        <label class="chclip" title="Attach a photo or file"><input type="file" id="chFile" multiple accept="${ACCEPT}" aria-label="Attach a photo or file">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5 12.6 20a5 5 0 0 1-7.1-7.1l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4L15.6 7.4"/></svg></label>
        ${Speech ? `<button class="chclip chmic" type="button" id="chMic" aria-pressed="false" aria-label="Dictate a message" title="Dictate a message"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg></button>` : ''}
        <textarea id="chatText" rows="1" maxlength="2000" placeholder="Message ${esc(cur === TEAMKEY ? 'the team' : titleOf(cur))}"></textarea>
        <button class="act" type="submit" id="chatSend">Send</button></form>
      <div id="chFiles"></div>
      <p class="status" id="chatSt" role="status"></p>`;
    if (drafts[cur]){ $('chatText').value = drafts[cur]; grow(); }
  }
  let drawLater = false;
  function drawList(toBottom){
    const box = $('chatList'); if (!box) return;
    // Don't redraw under someone watching a video; catch up when it's paused or ends.
    if (!toBottom && [...box.querySelectorAll('video')].some(v => !v.paused && !v.ended)){ drawLater = true; return; }
    drawLater = false;
    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    const list = msgsIn(cur).slice(-300);
    if (!list.length){ box.innerHTML = `<p class="note">No messages yet. ${cur === TEAMKEY ? 'Say hi to the team.' : 'Send the first one.'}</p>`; $('chatSt').textContent = msg; return; }
    const group = cur !== TEAMKEY && others(cur).length < 2 ? false : true;
    let h = '', lastDay = '', lastBy = '';
    list.forEach(m => {
      const day = dayOf(m.at); if (day !== lastDay){ h += `<div class="cday">${esc(day)}</div>`; lastDay = day; lastBy = ''; }
      const mine = m.by === ME_ID, canDel = mine || (EDIT && cur === TEAMKEY);
      h += `<div class="cmsg${mine ? ' me' : ''}">${group && !mine && m.by !== lastBy ? `<div class="cwho">${esc(m.byName || nameOf(m.by))}</div>` : ''}
        ${attHtml(m)}${m.text ? `<div class="bub">${esc(m.text)}</div>` : ''}
        ${reactsHtml(m)}
        <div class="meta">${m.pending ? 'Sending&hellip;' : esc(when(m.at))} &middot; <button class="link" type="button" data-rpick="${esc(m.id)}" aria-expanded="${pickFor === m.id}">${pickFor === m.id ? 'Close' : 'React'}</button>${canDel ? ` &middot; <button class="link" type="button" data-chdel="${esc(m.id)}">Delete</button>` : ''}</div></div>`;
      lastBy = m.by;
    });
    box.innerHTML = h;
    if (toBottom || nearBottom) box.scrollTop = box.scrollHeight;
    box.querySelectorAll('video').forEach(v => { const go = () => { if (drawLater) drawList(false); }; v.addEventListener('pause', go); v.addEventListener('ended', go); });
    box.querySelectorAll('img.chimg').forEach(i => i.addEventListener('load', () => { if (toBottom || nearBottom) box.scrollTop = box.scrollHeight; }, {once: true}));
    // A photo's address ran out before it was scrolled into view: get a new one (once a minute at most).
    box.querySelectorAll('img.chimg').forEach(i => i.addEventListener('error', () => { const p = i.dataset.pic;
      if (!p || Date.now() - (retried[p] || 0) < 60000) return;
      retried[p] = Date.now(); delete SHOWN[p]; delete URLS[p];
      signUrls([p]).then(ok => { if (ok && picUrl(p) && i.isConnected) i.src = picUrl(p); }); }));
    const missing = list.filter(m => m.file && m.file.path && !(isImg(m.file.type) ? picUrl(m.file.path) : hasUrl(m.file.path))).map(m => m.file.path);
    if (missing.length) signUrls(missing).then(ok => { if (ok && $('chatList') === box) drawList(false); });
    $('chatSt').textContent = msg;
  }

  function reactsHtml(m){
    const r = (m.reacts && typeof m.reacts === 'object') ? m.reacts : {};
    const chips = RX.filter(([k]) => Array.isArray(r[k]) && r[k].length).map(([k, e, l]) => { const who = r[k], mine = who.includes(ME_ID);
      const names = who.map(x => x === ME_ID ? 'You' : nameOf(x)).join(', ');
      return `<button type="button" class="creact${mine ? ' rxme' : ''}" data-react="${esc(m.id)}" data-kind="${k}" title="${esc(names)}" aria-label="${esc(l)}: ${esc(names)}${mine ? '. Tap to remove yours' : ''}" aria-pressed="${mine}">${e} ${who.length}</button>`; }).join('');
    const pick = pickFor === m.id ? `<div class="cpick" role="group" aria-label="Pick a reaction">${RX.map(([k, e, l]) => `<button type="button" data-react="${esc(m.id)}" data-kind="${k}" aria-label="${l}" title="${l}">${e}</button>`).join('')}</div>` : '';
    return chips || pick ? `<div class="creacts">${chips}</div>${pick}` : '';
  }
  async function react(id, kind){
    const coll = cur === TEAMKEY ? 'chat' : 'dm', m = msgsIn(cur).find(x => x.id === id); if (!m) return;
    // Show it right away; the database update arrives a moment later and replaces this.
    const r = {...(m.reacts || {})}, lst = (r[kind] || []).slice(), i = lst.indexOf(ME_ID);
    if (i >= 0) lst.splice(i, 1); else lst.push(ME_ID);
    if (lst.length) r[kind] = lst; else delete r[kind];
    const before = m.reacts; m.reacts = r; pickFor = null; drawList(false);
    const { error } = await SS.client.rpc('react', {p_collection: coll, p_id: id, p_kind: kind});
    if (error){ m.reacts = before; msg = 'That reaction did not save.'; drawList(false); }
  }
  function open(key, push){
    stopMic(); cur = key; msg = ''; shown = ''; FILES = []; pickFor = null;
    // Keep at most ONE back step for an open conversation. Opening another chat (from the list, the Messages tab or an alert)
    // replaces that step instead of stacking a new one, so Back always lands on the list in one tap and never on an older chat.
    if (push !== false){ if (history.state && history.state.ssChat) history.replaceState(ssStep({ssChat: key}), ''); else history.pushState(ssStep({ssChat: key}), ''); }
    draw(true); window.scrollTo(0, 0);
    if (key !== null && key !== 'new'){ const t = $('chatText'); if (t && matchMedia('(min-width:900px)').matches) t.focus(); }
  }
  function back(){ if (history.state && history.state.ssChat) history.back(); else open(null, false); }
  window.addEventListener('popstate', e => {
    if (!isChat()) return;
    const k = (e.state && e.state.ssChat) || null;
    // Back (or forward) never opens a conversation, it only ever returns to the list. Older app versions left extra
    // chat steps behind; landing on one of those used to reopen a different person's chat.
    if (k) history.replaceState(ssStep(), '');
    if (cur !== null) open(null, false);
  });
  window.ssChatHome = () => { stopMic(); cur = null; shown = ''; };   // Back to Messages from another section: the list
  // Tapping the Messages tab always goes back to the conversation list.
  document.addEventListener('click', e => { if (e.target.closest('[data-tab="msgs"]')){ stopMic(); cur = null; shown = ''; if (history.state && history.state.ssChat) history.back(); } }, true);

  view.addEventListener('click', async e => {
    const o = e.target.closest('[data-open]'); if (o) return open(o.dataset.open);
    if (e.target.closest('#chNew')){ picked = new Set(); return open('new'); }
    if (e.target.closest('#chBack')) return back();
    if (e.target.closest('#chStart')){
      if (!picked.size) return;
      const key = keyOf([ME_ID, ...picked]);
      if (!msgsIn(key).length) pending[key] = membersOf(key);
      cur = key; shown = ''; FILES = []; history.replaceState(ssStep({ssChat: key}), ''); draw(true);
      const t = $('chatText'); if (t) t.focus(); return;
    }
    const rp = e.target.closest('[data-rpick]'); if (rp){ pickFor = pickFor === rp.dataset.rpick ? null : rp.dataset.rpick; drawList(false); return; }
    const rx = e.target.closest('[data-react]'); if (rx){ react(rx.dataset.react, rx.dataset.kind); return; }
    const uf = e.target.closest('[data-unfile]'); if (uf){ FILES.splice(+uf.dataset.unfile, 1); drawFiles(); return; }
    const a = e.target.closest('a[data-att]');
    if (a && !a.getAttribute('href')){ e.preventDefault(); const w = window.open('', '_blank'); await signUrls([a.dataset.att]);
      if (hasUrl(a.dataset.att)){ if (w) w.location = URLS[a.dataset.att].url; else location.href = URLS[a.dataset.att].url; } else { if (w) w.close(); msg = 'That file could not be opened.'; $('chatSt').textContent = msg; } return; }
    const b = e.target.closest('[data-chdel]'); if (!b) return;
    if (b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'Delete? Tap again'; return; }
    const m = msgsIn(cur).find(x => x.id === b.dataset.chdel);
    try {
      await DB.collection(cur === TEAMKEY ? 'chat' : 'dm').doc(b.dataset.chdel).delete();
      if (m && m.file && m.file.path) SS.client.storage.from(BUCKET).remove([m.file.path]).catch(() => {});
    } catch(err){ msg = 'Delete did not go through.'; drawList(false); }
  });
  view.addEventListener('change', e => {
    if (e.target.id === 'chFile'){ addFiles(e.target.files); e.target.value = ''; return; }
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
    if (window.ssPushOn || !('Notification' in window) || Notification.permission !== 'granted') return;   // with push on, the server sends it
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
      if (!here) toast(`${who}${where}: ${preview(m)}`);
      sysNotify(who + (where || ' (private)'), preview(m));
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
    SS.client.rpc('team_people').then(r => { PEOPLE = (r && r.data) || []; if (isChat()) draw(false); }, () => {});
    db.collection('chat').onSnapshot(s => {
      TEAMMSG = s.docs.map(d => ({pending: d.pending, id: d.id, uid: 'c:' + d.id, key: TEAMKEY, ...d.data()})).filter(m => m.text || m.file).sort(byTime);
      gotTeam = true; changed();
    }, () => { gotTeam = true; if (isChat() && $('chatList')) $('chatList').innerHTML = '<p class="note">Messages could not load. Check your connection and reopen the app.</p>'; });
    db.collection('dm').onSnapshot(s => {
      DMS = s.docs.map(d => { const x = d.data(); return {pending: d.pending, id: d.id, uid: 'd:' + d.id, ...x, key: keyOf(x.members || [])}; })
        .filter(m => (m.text || m.file) && (m.members || []).includes(ME_ID)).sort(byTime);
      gotDm = true; changed();
    }, () => { gotDm = true; changed(); });
    if (isChat()) draw(true);
  })();
  document.addEventListener('visibilitychange', markRead);

  let sending = false;       // files are on their way
  const newMsg = (key, extra) => ({text: '', by: ME_ID, byName: myPerson || ME_ID, at: new Date().toISOString(), ...(key === TEAMKEY ? {} : {members: membersOf(key)}), ...extra});
  const collOf = key => key === TEAMKEY ? 'chat' : 'dm';
  function setText(key, text){ if (text) drafts[key] = text; else delete drafts[key]; if (cur === key && $('chatText')){ $('chatText').value = text; grow(); } }
  function say(key, t){ if (cur !== key) return; msg = t; if ($('chatSt')) $('chatSt').textContent = t; }
  // Text shows in the conversation the moment Send is pressed ("Sending..." until it is saved). If it fails, the words come back to the box.
  function sendText(key, text){
    setText(key, ''); say(key, '');
    DB.collection(collOf(key)).add(newMsg(key, {text})).then(() => {}, () => {
      const now = drafts[key] || ''; setText(key, now ? text + '\n' + now : text);
      if (cur === key) say(key, 'That message did not send. It is back in the box: check your connection and try again.');
      else toast('A message did not send. Open that conversation to try again.'); });
  }
  async function send(){
    const ta = $('chatText'), text = ta.value.trim(), key = cur;
    if ((!text && !FILES.length) || !key || sending) return;
    if (!ME_ID || !DB){ $('chatSt').textContent = ME_ID ? 'Still connecting. Try again in a moment.' : 'Sign in to send messages.'; return; }
    stopMic(); ta.focus();
    if (!FILES.length){ sendText(key, text); drawList(true); return; }
    sending = true; $('chatSend').disabled = true;
    const files = FILES; let words = text, bad = null;
    try {
      const uid = await myUid(); if (!uid) throw new Error('no user');
      while (files.length){
        const f = bad = files[0]; say(key, `Sending ${f.name}...`);
        const p = await prepare(f), rnd = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
        const path = `${key === TEAMKEY ? 'team' : 'dm'}/${uid}/${rnd}/${p.name.replace(/[^\w.\-]+/g, '_').slice(-80) || 'file'}`;
        const { error } = await SS.client.storage.from(BUCKET).upload(path, p.blob, {contentType: p.type, upsert: false});
        if (error) throw error;
        const file = {path, name: p.name, type: p.type, size: p.blob.size}; if (p.w) { file.w = p.w; file.h = p.h; }
        await DB.collection(collOf(key)).add(newMsg(key, {file, ...(words ? {text: words} : {})}));
        files.shift(); bad = null; if (FILES === files) drawFiles();
        // Keep anything typed while the file was going out.
        if (words){ const d = cur === key && $('chatText') ? $('chatText').value : drafts[key] || ''; setText(key, d.trim() === words ? '' : d.startsWith(words) ? d.slice(words.length).trim() : d); words = ''; }
      }
      say(key, '');
    } catch(e){ const t = `${bad ? bad.name : 'That file'} did not send. Check your connection and try again.`; if (cur === key) say(key, t); else toast(t); }
    sending = false; if ($('chatSend')) $('chatSend').disabled = false; if (FILES === files) drawFiles();
  }
  view.addEventListener('submit', e => { e.preventDefault(); send(); });
  view.addEventListener('keydown', e => { if (e.target.id === 'chatText' && e.key === 'Enter' && !e.shiftKey && !e.isComposing){ e.preventDefault(); send(); } });
  view.addEventListener('input', e => { if (e.target.id !== 'chatText') return; stopMic(); drafts[cur] = e.target.value; grow(); });
  // Pressing Send must not close the phone's keyboard first: that moves the page, and the tap can land on something else.
  view.addEventListener('mousedown', e => { if (e.target.closest('#chatSend')) e.preventDefault(); });

  // ---------------------------------------------------------------- dictation (computers)
  // Click the mic, talk, check the words, then Send. Nothing is sent until Send.
  // Where the browser can turn speech into text on the computer itself, that is always used, so no audio leaves it.
  // Other browsers use their maker's speech service (Google for older Chrome, Apple for Safari).
  function grow(){ const t = $('chatText'); if (!t) return; t.style.height = ''; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; t.scrollTop = t.scrollHeight; }
  let mic = null, micBusy = false;
  async function micLocal(lang){   // 'yes' = on this computer, 'no' = this browser can't, 'wait' = its language file is not ready
    if (typeof Speech.available !== 'function') return 'no';
    const o = {langs: [lang], processLocally: true};
    try {
      const a = await Speech.available(o);
      if (a === 'available') return 'yes'; if (a === 'unavailable') return 'no';
      micSay('Getting dictation ready on this computer. This happens once...');
      return await Speech.install(o) ? 'yes' : 'wait';
    } catch(e){ return 'no'; }
  }
  function micLook(on){ const b = $('chMic'); if (!b) return; b.setAttribute('aria-pressed', on); b.title = on ? 'Stop dictating' : 'Dictate a message'; b.setAttribute('aria-label', b.title); }
  function micSay(t){ msg = t; const s = $('chatSt'); if (s) s.textContent = t; }
  // drop = ignore anything still being worked out (the message was sent, edited or left)
  function stopMic(drop = true){ const r = mic; if (!r) return; if (drop){ mic = null; r.drop = true; micLook(false); micSay(''); } try { drop ? r.abort() : r.stop(); } catch(e){} }
  async function startMic(){
    const key = cur, lang = navigator.language || 'en-US'; if (micBusy) return;
    micBusy = true; const how = await micLocal(lang); micBusy = false;
    const ta = $('chatText'); if (!ta || cur !== key) return;
    if (how === 'wait') return micSay('Dictation is not ready on this computer yet. Try again in a few minutes.');
    const r = new Speech(); mic = r; r.lang = lang; if (how === 'yes') r.processLocally = true; r.continuous = true; r.interimResults = true;
    const before = ta.value.slice(0, ta.selectionStart), after = ta.value.slice(ta.selectionEnd);
    r.onresult = e => {
      if (r.drop || cur !== key) return;
      const said = [...e.results].map(x => x[0].transcript.trim()).filter(Boolean).join(' ').replace(/ ([.,!?])/g, '$1'), t = $('chatText'); if (!t) return;
      const a = before + (before && !/\s$/.test(before) && said ? ' ' : '') + said;
      t.value = (a + (after && !/^\s/.test(after) && said ? ' ' : '') + after).slice(0, 2000);
      t.selectionStart = t.selectionEnd = Math.min(a.length, t.value.length); drafts[key] = t.value; grow();
    };
    r.onerror = e => { if (r.drop) return; r.bad = {'not-allowed': 'The microphone is blocked. Allow it for this site in your browser settings, then try again.', 'service-not-allowed': 'Dictation is turned off in this browser.',
      'audio-capture': 'No microphone was found.', network: 'Dictation needs an internet connection.', 'no-speech': "Didn't hear anything. Click the mic to try again."}[e.error] || 'Dictation stopped. Click the mic to try again.'; };
    r.onend = () => { if (mic === r) mic = null; if (r.drop) return; micLook(false); micSay(r.bad || ''); };
    try { r.start(); micLook(true); micSay('Listening. Click the mic again when you are done.'); ta.focus(); }
    catch(e){ mic = null; micLook(false); micSay('Dictation could not start. Try again.'); }
  }
  view.addEventListener('click', e => { if (!e.target.closest('#chMic')) return; mic ? stopMic(false) : startMic(); });
  view.addEventListener('keydown', e => { if (e.key === 'Escape' && mic){ e.preventDefault(); stopMic(false); } });

  if (isChat()) renderMe();
})();
