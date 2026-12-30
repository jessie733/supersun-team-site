/* Supersun Team: sign-in screen + the small data layer the board talks to.
   The board was first built as a Claude artifact; this file gives it the same
   `claude.use('db' | 'user' | 'downloads')` calls, backed by Supabase.
   Security lives in the database rules (supabase/01_schema.sql), not here. */
(function () {
  const cfg = window.SUPERSUN_CONFIG || {};
  const sb = window.SS_CLIENT || window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
  });
  const ME = { email: '', person: '', role: '' };
  let readyResolve; const ready = new Promise(r => { readyResolve = r; });
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const err = (e, fallback) => { const x = new Error((e && e.message) || fallback || 'error'); x.code = (e && e.code) || fallback || 'error'; return x; };

  // ------------------------------------------------------------------ sign-in screen
  const css = `
  #ssLogin{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:20px;background:var(--bg,#f6f7f9);font-family:var(--f-body,system-ui,sans-serif);color:var(--ink,#152238)}
  #ssLogin .box{width:min(400px,100%);background:var(--panel,#fff);border:1px solid var(--line,#d9dee6);border-top:5px solid var(--sun,#e8a317);border-radius:14px;padding:26px 24px}
  #ssLogin h1{font-family:var(--f-display,system-ui);font-size:26px;margin:0 0 4px;color:var(--navy,#1f3864);display:flex;gap:10px;align-items:center}
  #ssLogin p{margin:6px 0 16px;color:var(--muted,#5b6778);font-size:14px;line-height:1.45}
  #ssLogin label{display:block;font-size:13px;font-weight:600;margin:0 0 6px}
  #ssLogin input{width:100%;font:inherit;font-size:17px;padding:11px 12px;border:1px solid var(--line,#d9dee6);border-radius:9px;background:var(--panel,#fff);color:inherit}
  #ssLogin input.code{letter-spacing:8px;text-align:center;font-size:24px;font-variant-numeric:tabular-nums}
  #ssLogin button{width:100%;margin-top:12px;font:inherit;font-size:16px;font-weight:600;padding:11px;border-radius:9px;border:0;background:var(--navy,#1f3864);color:var(--panel,#fff);cursor:pointer}
  #ssLogin button.alt{background:none;color:var(--navy,#1f3864);font-weight:500;font-size:14px;padding:6px}
  #ssLogin button:disabled{opacity:.6;cursor:default}
  #ssLogin .msg{min-height:20px;font-size:13.5px;margin-top:10px;color:var(--bad,#c62828)}
  #ssLogin .ok{color:var(--good,#2e7d32)}
  .ss-who{margin-left:auto;display:flex;gap:8px;align-items:center;font-size:13px;color:var(--muted,#5b6778)}`;
  const bolt = '<svg width="16" height="24" viewBox="0 0 14 22" aria-hidden="true"><path d="M8 0 0 13h5l-2 9 11-14H8z" fill="#e8a317"/></svg>';
  function showLogin(note) {
    let el = document.getElementById('ssLogin');
    if (!el) { el = document.createElement('div'); el.id = 'ssLogin'; document.body.appendChild(el); }
    el.innerHTML = `<form class="box" id="ssEmailForm" novalidate>
      <h1>${bolt}Supersun Team</h1>
      <p>Sign in with your email. We'll send you a 6-digit code.</p>
      <label for="ssEmail">Email</label>
      <input id="ssEmail" type="email" autocomplete="email" inputmode="email" required>
      <button type="submit" id="ssSend">Send my code</button>
      <div class="msg" id="ssMsg" role="status">${esc(note || '')}</div></form>`;
    const saved = localStorage.getItem('ssLastEmail'); if (saved) document.getElementById('ssEmail').value = saved;
    document.getElementById('ssEmailForm').onsubmit = async e => {
      e.preventDefault();
      const email = document.getElementById('ssEmail').value.trim().toLowerCase(), msg = document.getElementById('ssMsg'), b = document.getElementById('ssSend');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = 'Type your full email address.'; return; }
      b.disabled = true; msg.textContent = '';
      const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
      b.disabled = false;
      if (error) { msg.textContent = /rate|seconds/i.test(error.message || '') ? 'Too many codes requested. Wait a minute and try again.' : "We couldn't send the code. Check the email and try again."; return; }
      localStorage.setItem('ssLastEmail', email); showCode(email);
    };
  }
  function showCode(email) {
    const el = document.getElementById('ssLogin');
    el.innerHTML = `<form class="box" id="ssCodeForm" novalidate>
      <h1>${bolt}Check your email</h1>
      <p>We sent a 6-digit code to <b>${esc(email)}</b>. It can take a minute. Check spam if you don't see it.</p>
      <label for="ssCode">Code</label>
      <input id="ssCode" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="8" pattern="[0-9]*" required>
      <button type="submit" id="ssVerify">Sign in</button>
      <button type="button" class="alt" id="ssBack">Use a different email</button>
      <div class="msg" id="ssMsg" role="status"></div></form>`;
    const inp = document.getElementById('ssCode'); inp.focus();
    let auto = null;
    inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 8); clearTimeout(auto);
      if (inp.value.length === 8) document.getElementById('ssCodeForm').requestSubmit();
      else if (inp.value.length === 6) auto = setTimeout(() => document.getElementById('ssCodeForm').requestSubmit(), 700); };
    document.getElementById('ssBack').onclick = () => showLogin();
    document.getElementById('ssCodeForm').onsubmit = async e => {
      e.preventDefault();
      const token = inp.value.trim(), msg = document.getElementById('ssMsg'), b = document.getElementById('ssVerify');
      if (token.length < 6) { msg.textContent = 'Type the code from the email.'; return; }
      b.disabled = true; msg.textContent = '';
      const { data, error } = await sb.auth.verifyOtp({ email, token, type: 'email' });
      b.disabled = false;
      if (error || !data || !data.session) { msg.textContent = 'That code did not work. Check it, or go back and get a new one.'; return; }
      await afterSignIn(data.session, true);
    };
  }
  // A signed-in phone stays signed in for 30 days, then asks for a new email code (a lost phone doesn't keep access forever).
  const MAXAGE = 30 * 86400000;
  async function afterSignIn(session, fresh) {
    if (fresh) localStorage.setItem('ssSignedAt', String(Date.now()));
    const at = +localStorage.getItem('ssSignedAt') || 0;
    if (!at) localStorage.setItem('ssSignedAt', String(Date.now()));
    else if (Date.now() - at > MAXAGE) { await sb.auth.signOut(); localStorage.removeItem('ssSignedAt'); showLogin('For security, sign in again with a new code every 30 days.'); return; }
    const email = String((session.user && session.user.email) || '').toLowerCase();
    // Ask for the lists every screen needs at the same time as the team-list check, instead of after it.
    // Nothing is shown until that check passes, and the database only returns what this person may see.
    ['progress', 'goals', 'tasks', 'settings', 'daily', 'seats', 'hrdocs', 'policy', 'signoffs', 'ideas', 'chat', 'dm', 'reports'].forEach(load);
    const { data, error } = await sb.from('members').select('email,person,role,active').eq('email', email).maybeSingle();
    if (error || !data || !data.active) {
      await sb.auth.signOut(); Object.keys(stores).forEach(c => { delete stores[c]; });
      showLogin(error ? "Couldn't check the team list. Try again in a minute." : `${email} isn't on the Supersun team list yet. Ask Jessie to add you.`);
      return;
    }
    ME.email = email; ME.person = data.person; ME.role = data.role;
    const el = document.getElementById('ssLogin'); if (el) el.remove();
    addWhoChip(); openChan(); readyResolve();
  }
  function addWhoChip() {
    const bar = document.querySelector('.viewbar'); if (!bar || document.querySelector('.ss-who')) return;
    const w = document.createElement('span'); w.className = 'ss-who';
    w.innerHTML = `<span></span><button class="ghost" type="button">Sign out</button>`;
    w.firstChild.textContent = ME.person + (ME.role === 'leader' ? ' (leader)' : ME.role === 'coach' ? ' (view only)' : '');
    w.lastChild.onclick = async () => { await sb.auth.signOut(); localStorage.removeItem('ssSignedAt'); location.reload(); };
    bar.appendChild(w);
  }

  // ------------------------------------------------------------------ data layer
  // Each list (collection) is downloaded once and kept in memory while the app is open. After that only what changed is
  // applied: live events from the database as they happen, and a small "what did I miss?" check after a gap.
  // Nothing here is saved on the device: an old saved copy could overwrite newer checkmarks, and a lost phone would hold it.
  const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(15)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
  const clone = v => JSON.parse(JSON.stringify(v));
  const docSnap = (id, data, pending) => ({ id, exists: !!data, pending: !!pending, data: () => (data ? clone(data) : undefined) });
  const PAGE = 1000;                 // the database never returns more than this many rows at once
  const FAST = ['progress', 'tasks', 'chat', 'dm'];   // shown on screen right away, before the database confirms
  const stores = {};                 // collection -> {rows, max, loaded, loading, dirty, subs, errs, touched}
  const docSubs = {};                // 'collection/id' -> Set of refresh functions (single documents, e.g. the cash plan)
  const storeOf = c => stores[c] || (stores[c] = { c, rows: new Map(), max: '', loaded: false, loading: null, dirty: false, subs: new Set(), errs: new Set(), touched: new Map(), note: null, idsAt: 0 });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const newer = (a, b) => !b || (a && Date.parse(a) >= Date.parse(b));

  function notify(s) {               // tell the screens, once, after a burst of changes
    if (s.note) return;
    s.note = setTimeout(() => { s.note = null; const docs = snapDocs(s); s.subs.forEach(f => f({ docs })); }, 0);
  }
  const snapDocs = s => [...s.rows].map(([id, r]) => docSnap(id, r.data, r.pending));
  function put(s, row) {             // a row from the database; true if the screen needs to change
    const old = s.rows.get(row.id);
    if (row.updated_at && newer(row.updated_at, s.max)) s.max = row.updated_at;
    if (old && old.u && !newer(row.updated_at, old.u)) return false;
    if (old && old.pending) return false;          // our own change is still being saved
    s.rows.set(row.id, { data: row.data, u: row.updated_at });
    return !old || !same(old.data, row.data);
  }
  async function pages(make) {
    let out = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await make().range(from, from + PAGE - 1);
      if (error) throw error;
      out = out.concat(data || []);
      if (!data || data.length < PAGE) return out;
    }
  }
  // First download of a list. A failed load (weak signal, an expired sign-in) is tried again a few times before it counts as an error.
  function load(c) {
    const s = storeOf(c);
    if (s.loaded || s.loading) return s.loading;
    s.loading = (async () => {
      for (let tries = 0; ; tries++) {
        try {
          const rows = await pages(() => sb.from('docs').select('id,data,updated_at').eq('collection', c).order('id'));
          rows.forEach(r => put(s, r));
          s.loaded = true; s.loading = null; s.idsAt = Date.now(); notify(s);
          if (s.dirty) { s.dirty = false; catchUp([c]); }
          return;
        } catch (e) {
          if (tries >= 4) { s.loading = null; s.errs.forEach(f => f(err(e, 'read_failed'))); return; }
          if (tries === 1) { try { await sb.auth.refreshSession(); } catch (x) {} }
          await wait([1000, 2500, 5000, 10000][tries]);
        }
      }
    })();
    return s.loading;
  }
  // "What did I miss?": rows changed since the newest one we have. The full list of ids (to notice deleted ones) is a much
  // bigger download, so it is only fetched every few minutes, or when asked for (reconnecting, a failed save).
  const IDS_EVERY = 300000;
  const sinceOf = s => {
    if (!s.max) return `collection.eq.${s.c}`;
    // Recent changes can reach the database slightly out of order, so look back a little when the newest one is recent.
    const recent = Math.abs(Date.now() - Date.parse(s.max)) < 600000;
    return `and(collection.eq.${s.c},updated_at.${recent ? 'gte' : 'gt'}."${recent ? new Date(Date.parse(s.max) - 120000).toISOString() : s.max}")`;
  };
  let catching = null, again = null;
  function catchUp(cs, full) {
    if (full) cs.forEach(c => { if (stores[c]) stores[c].idsAt = 0; });
    if (catching) { again = new Set([...(again || []), ...cs]); return catching; }
    catching = runCatchUp(cs).catch(() => false).then(ok => { catching = null; const a = again; again = null; if (a) return catchUp([...a]); return ok; });
    return catching;
  }
  async function runCatchUp(cs) {
    const list = cs.map(c => stores[c]).filter(s => s && s.loaded);
    cs.forEach(c => { const s = stores[c]; if (s && !s.loaded) { if (s.loading) s.dirty = true; else if (s.subs.size) load(c); } });
    if (!list.length) return true;
    const t0 = performance.now(), at = Date.now(), whole = list.filter(s => at - s.idsAt >= IDS_EVERY), names = whole.map(s => s.c);
    whole.forEach(s => { s.idsAt = at; });
    const [rows, ids] = await Promise.all([
      pages(() => sb.from('docs').select('collection,id,data,updated_at').or(list.map(sinceOf).join(',')).order('collection').order('id')),
      whole.length ? pages(() => sb.from('docs').select('collection,id').in('collection', names).order('collection').order('id')) : []
    ]).catch(e => { whole.forEach(s => { s.idsAt = 0; }); throw e; });
    const changed = new Set(), have = {}; names.forEach(c => { have[c] = new Set(); });
    const mine = (s, id) => (s.touched.get(id) || 0) >= t0;     // we changed it ourselves since this check began
    rows.forEach(r => { const s = stores[r.collection]; if (!mine(s, r.id) && put(s, r)) changed.add(s); });
    ids.forEach(r => have[r.collection].add(r.id));
    const missing = [];
    whole.forEach(s => {
      [...s.rows].forEach(([id, r]) => { if (!have[s.c].has(id) && !r.pending && !mine(s, id)) { s.rows.delete(id); changed.add(s); } });
      have[s.c].forEach(id => { if (!s.rows.has(id) && !mine(s, id)) missing.push([s, id]); });
      s.touched.forEach((t, id) => { if (t < t0) s.touched.delete(id); });
    });
    // Something we can see now but could not before (a changed role, for example): fetch just those.
    for (const s of new Set(missing.map(m => m[0]))) {
      const want = missing.filter(m => m[0] === s).map(m => m[1]);
      for (let i = 0; i < want.length; i += 50) {
        const { data } = await sb.from('docs').select('id,data,updated_at').eq('collection', s.c).in('id', want.slice(i, i + 50));
        (data || []).forEach(r => { if (!mine(s, r.id) && put(s, r)) changed.add(s); });
      }
    }
    changed.forEach(notify);
    return true;
  }
  const soon = {};                   // a short, shared delay before checking a list again
  const checkSoon = (c, ms = 400, full) => { if (full && stores[c]) stores[c].idsAt = 0; clearTimeout(soon[c]); soon[c] = setTimeout(() => catchUp([c]), ms); };

  // One live channel for everything. The database only sends each person the rows they may see.
  let chan = null, chanDown = false;
  function onEvent(p) {
    const row = (p.new && p.new.id) ? p.new : p.old || {}, c = row.collection, s = stores[c];
    const ds = docSubs[c + '/' + row.id]; if (ds) ds.forEach(f => f());
    if (!s) return;
    if (!s.loaded) { s.dirty = true; return; }
    if (p.eventType === 'DELETE') { if (!row.id) return checkSoon(c, 400, true); s.touched.set(row.id, performance.now()); if (s.rows.delete(row.id)) notify(s); return; }
    if (!row.data || (p.errors && p.errors.length)) return checkSoon(c);     // too big to send live: fetch it
    if (put(s, row)) notify(s);
  }
  function openChan() {
    const old = chan; chan = null;
    if (old) { try { sb.removeChannel(old); } catch (e) {} }
    const ch = sb.channel('docs-' + rid().slice(0, 6))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, onEvent)
      .subscribe(status => {
        if (chan !== ch) return;
        if (status === 'SUBSCRIBED') { chanDown = false; catchUp(Object.keys(stores), true); }
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          if (chanDown) return; chanDown = true;
          setTimeout(() => { chanDown = false; if (chan === ch && !document.hidden) openChan(); }, 3000);
        }
      });
    chan = ch;
  }
  // Coming back to the app (or back online): make sure the sign-in is fresh, reconnect if the live channel dropped, and pick up
  // only what changed meanwhile. After a longer sleep a phone's live connection can look "joined" but be dead, so it is rebuilt.
  let hiddenAt = document.hidden ? Date.now() : 0, resuming = false;
  async function resume(hard) {
    if (resuming || !ME.email) return; resuming = true;
    try {
      try { const { data } = await sb.auth.getSession(); if (data && data.session) sb.realtime.setAuth(data.session.access_token); } catch (e) {}
      if (hard === true || !sb.realtime.isConnected() || !chan || chan.state !== 'joined') {
        const old = chan; chan = null; if (old) { try { sb.removeChannel(old); } catch (e) {} }
        if (hard === true) { try { sb.realtime.disconnect(); } catch (e) {} }
        openChan();
      }
      catchUp(Object.keys(stores));
      Object.values(docSubs).forEach(set => set.forEach(f => f()));
    } finally { resuming = false; }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (!hiddenAt) return;
    const away = Date.now() - hiddenAt;
    if (away > 2000) resume(away > 60000);
  });
  // Safety net: while the app is open, messages are re-checked every 20 seconds even if the live connection
  // silently stopped (only new ones are downloaded), and a dead connection is rebuilt. A screen nobody has touched
  // for 5 minutes is checked every 2 minutes instead, and straight away when someone touches it again.
  let usedAt = Date.now(), polledAt = 0;
  const IDLE = 300000;
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => window.addEventListener(ev, () => {
    const was = usedAt; usedAt = Date.now();
    if (usedAt - was > IDLE && ME.email) { polledAt = usedAt; catchUp(['chat', 'dm', 'reports']); }
  }, { passive: true, capture: true }));
  window.ssIdleFor = () => Date.now() - usedAt;
  setInterval(() => {
    if (document.hidden || !ME.email) return;
    if (Date.now() - usedAt > IDLE && Date.now() - polledAt < 115000 && sb.realtime.isConnected()) return;
    polledAt = Date.now();
    catchUp(['chat', 'dm', 'reports']);
    if (!sb.realtime.isConnected()) resume(true);
  }, 20000);
  // A phone alert for a new message also tells the open app to load it straight away.
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => {
    const c = e.data && e.data.ssRefresh; if (c && stores[c]) catchUp([c]);
  });
  window.addEventListener('online', () => resume());
  window.addEventListener('pageshow', e => { if (e.persisted) resume(); });

  async function getDoc(c, id) {
    const { data, error } = await sb.from('docs').select('id,data').eq('collection', c).eq('id', id).maybeSingle();
    if (error) throw err(error, 'read_failed');
    return docSnap(id, data ? data.data : null);
  }
  // Our own changes. Checkmarks, tasks and messages show at once and are put back if the save fails.
  // Saves to the same document go one after another, so quick taps can't arrive out of order and undo each other.
  const lines = {};
  function write(c, id, next, save) {
    const s = stores[c], key = c + '/' + id, fast = s && s.loaded && FAST.includes(c);
    const had = s && s.rows.get(id);
    const good = had && had.good !== undefined ? had.good : had ? { data: had.data, u: had.u } : null;   // last version the database confirmed
    const show = pending => {
      if (!s || !s.loaded) return null;
      const cur = s.rows.get(id), data = next(cur ? cur.data : null);
      s.touched.set(id, performance.now());
      if (data === undefined) { checkSoon(c, 0, true); return null; }
      if (data === null) s.rows.delete(id);
      else s.rows.set(id, { data, u: cur ? cur.u : '', pending, good: pending ? good : undefined });
      notify(s); return s.rows.get(id) || 'gone';
    };
    const mark = fast ? show(true) : null;
    const run = async () => {
      const { error } = await save();
      if (error) {
        if (mark) {
          const cur = s.rows.get(id);
          if (cur === mark || (mark === 'gone' && !cur)) { good ? s.rows.set(id, good) : s.rows.delete(id); s.touched.set(id, performance.now()); notify(s); }
          checkSoon(c, 400, true);
        }
        throw err(error, 'write_failed');
      }
      if (mark) {
        s.touched.set(id, performance.now());
        const cur = s.rows.get(id);
        if (cur && cur === mark) { s.rows.set(id, { data: cur.data, u: cur.u }); notify(s); }
        else if (cur && cur.pending && mark !== 'gone') cur.good = { data: mark.data, u: mark.u };   // a later change is still saving
      } else show(false);
      if (docSubs[key]) docSubs[key].forEach(f => f());
      if (s) checkSoon(c);
    };
    const p = (lines[key] || Promise.resolve()).catch(() => {}).then(run);
    lines[key] = p; p.catch(() => {}).then(() => { if (lines[key] === p) delete lines[key]; });
    return p;
  }
  const setDoc = (c, id, data) => { const d = clone(data); return write(c, id, () => d, () => sb.from('docs').upsert({ collection: c, id, data: d })); };
  const updateDoc = (c, id, patch) => { const d = clone(patch); return write(c, id, old => (old ? { ...old, ...d } : undefined), () => sb.rpc('doc_update', { p_collection: c, p_id: id, p_patch: d })); };
  const deleteDoc = (c, id) => write(c, id, () => null, () => sb.from('docs').delete().eq('collection', c).eq('id', id));
  function listen(c, next, onErr) {
    const s = storeOf(c);
    s.subs.add(next); if (onErr) s.errs.add(onErr);
    if (s.loaded) setTimeout(() => { if (s.subs.has(next)) next({ docs: snapDocs(s) }); }, 0); else load(c);
    return () => { s.subs.delete(next); s.errs.delete(onErr); };
  }
  function docRef(c, id) {
    return {
      id,
      get: () => getDoc(c, id),
      set: d => setDoc(c, id, d),
      update: p => updateDoc(c, id, p),
      delete: () => deleteDoc(c, id),
      onSnapshot(next, onErr) {
        if (c === 'settings') {        // a few small documents: share one download
          let last;
          return listen(c, sn => { const d = sn.docs.find(x => x.id === id) || docSnap(id, null), k = JSON.stringify(d.data() || null); if (k !== last) { last = k; next(d); } }, onErr);
        }
        const run = () => getDoc(c, id).then(next, e => onErr && onErr(e)), key = c + '/' + id;
        run(); (docSubs[key] || (docSubs[key] = new Set())).add(run);
        return () => docSubs[key].delete(run);
      }
    };
  }
  function collRef(c) {
    return {
      doc: id => docRef(c, id),
      add: async d => { const id = rid(); await setDoc(c, id, d); return { id }; },
      onSnapshot: (next, onErr) => listen(c, next, onErr)
    };
  }
  const db = {
    collection: collRef,
    doc: path => { const i = path.lastIndexOf('/'); return docRef(path.slice(0, i), path.slice(i + 1)); }
  };
  const user = {
    canEdit: async () => ME.role === 'leader',
    isOwner: async () => ME.role === 'leader',
    id: async () => ME.email || null,
    person: () => ME.person,
    role: () => ME.role,
    profiles: async ids => Object.fromEntries([].concat(ids).map(i => [i, { id: i, name: i }]))
  };
  const downloads = {
    save: async ({ filename, data }) => {
      const url = URL.createObjectURL(new Blob([data], { type: 'text/csv' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: filename });
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
  };
  // Team list admin (leaders only; the database refuses anyone else).
  const members = {
    list: async () => { const { data, error } = await sb.from('members').select('email,person,role,active').order('person'); if (error) throw err(error); return data || []; },
    save: async m => { const { error } = await sb.from('members').upsert({ email: String(m.email).trim().toLowerCase(), person: m.person, role: m.role || 'member', active: m.active !== false }); if (error) throw err(error); },
    remove: async email => { const { error } = await sb.from('members').delete().eq('email', email); if (error) throw err(error); }
  };
  window.SS = { members, me: ME, client: sb };
  window.claude = {
    use: async name => {
      await ready;
      if (name === 'db') return db;
      if (name === 'user') return user;
      if (name === 'downloads') return downloads;
      return null;
    }
  };

  // ------------------------------------------------------------------ start
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  const start = async () => {
    const { data } = await sb.auth.getSession();
    if (data && data.session) await afterSignIn(data.session); else showLogin();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
