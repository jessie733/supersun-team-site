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
    const { data, error } = await sb.from('members').select('email,person,role,active').eq('email', email).maybeSingle();
    if (error || !data || !data.active) {
      await sb.auth.signOut();
      showLogin(error ? "Couldn't check the team list. Try again in a minute." : `${email} isn't on the Supersun team list yet. Ask Jessie to add you.`);
      return;
    }
    ME.email = email; ME.person = data.person; ME.role = data.role;
    const el = document.getElementById('ssLogin'); if (el) el.remove();
    addWhoChip(); readyResolve();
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
  const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(15)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
  const clone = v => JSON.parse(JSON.stringify(v));
  const docSnap = (id, data) => ({ id, exists: !!data, data: () => (data ? clone(data) : undefined) });
  const watchers = {};               // collection -> Set of refresh functions
  const chans = {};                  // collection -> live channel
  const inflight = {};              // collection -> the load in progress, shared by every screen watching it
  const fire = c => { delete inflight[c]; (watchers[c] || []).forEach(f => f()); };
  // One live channel per collection. Phones drop it when the app goes to the background; if it closes or errors
  // while the app is open, open a fresh one and reload that collection, so nothing sent meanwhile is missed.
  function openChan(c) {
    const old = chans[c]; chans[c] = null;
    if (old) { try { sb.removeChannel(old); } catch (e) {} }
    let t = null, wasDown = false;
    const ch = sb.channel('docs-' + c + '-' + rid().slice(0, 6))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'docs', filter: 'collection=eq.' + c },
        () => { clearTimeout(t); t = setTimeout(() => fire(c), 150); })
      .subscribe(status => {
        if (chans[c] !== ch) return;
        if (status === 'SUBSCRIBED') { if (wasDown) fire(c); wasDown = false; }
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          wasDown = true;
          if (!document.hidden) setTimeout(() => { if (chans[c] === ch && !document.hidden) { openChan(c); fire(c); } }, 3000);
        }
      });
    chans[c] = ch;
  }
  function watch(c, fn) {
    if (!watchers[c]) { watchers[c] = new Set(); openChan(c); }
    watchers[c].add(fn);
    return () => watchers[c].delete(fn);
  }
  // Coming back to the app (or back online): make sure the sign-in is fresh, reconnect any channel that dropped,
  // and reload everything once, so messages sent while the phone was asleep show up without closing the app.
  // After a longer sleep a phone's live connection can look "joined" but be dead, so it is rebuilt from scratch.
  let hiddenAt = 0, resuming = false;
  async function resume(hard) {
    if (resuming || !ME.email) return; resuming = true;
    try { const { data } = await sb.auth.getSession(); if (data && data.session) sb.realtime.setAuth(data.session.access_token); } catch (e) {}
    if (hard || !sb.realtime.isConnected()) { try { sb.realtime.disconnect(); } catch (e) {} }
    Object.keys(watchers).forEach(c => { const ch = chans[c]; if (hard || !ch || ch.state !== 'joined') openChan(c); fire(c); });
    resuming = false;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    const away = Date.now() - hiddenAt;
    if (away > 2000) resume(away > 60000);
  });
  // Safety net: while the app is open, messages are re-checked every 20 seconds even if the live connection
  // silently stopped (it only costs a few KB), and a dead connection is rebuilt.
  setInterval(() => {
    if (document.hidden || !ME.email) return;
    ['chat', 'dm'].forEach(c => { if (watchers[c]) fire(c); });
    if (!sb.realtime.isConnected()) resume(true);
  }, 20000);
  // A phone alert for a new message also tells the open app to load it straight away.
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => {
    const c = e.data && e.data.ssRefresh; if (c && watchers[c]) fire(c);
  });
  window.addEventListener('online', resume);
  window.addEventListener('pageshow', e => { if (e.persisted) resume(); });
  const refreshNow = c => fire(c);   // our own writes show at once
  async function getDoc(c, id) {
    const { data, error } = await sb.from('docs').select('id,data').eq('collection', c).eq('id', id).maybeSingle();
    if (error) throw err(error, 'read_failed');
    return docSnap(id, data ? data.data : null);
  }
  async function setDoc(c, id, data) {
    const { error } = await sb.from('docs').upsert({ collection: c, id, data: clone(data) });
    if (error) throw err(error, 'write_failed'); refreshNow(c);
  }
  async function updateDoc(c, id, patch) {
    const { error } = await sb.rpc('doc_update', { p_collection: c, p_id: id, p_patch: clone(patch) });
    if (error) throw err(error, 'write_failed'); refreshNow(c);
  }
  async function deleteDoc(c, id) {
    const { error } = await sb.from('docs').delete().eq('collection', c).eq('id', id);
    if (error) throw err(error, 'write_failed'); refreshNow(c);
  }
  function docRef(c, id) {
    return {
      id,
      get: () => getDoc(c, id),
      set: d => setDoc(c, id, d),
      update: p => updateDoc(c, id, p),
      delete: () => deleteDoc(c, id),
      onSnapshot(next, onErr) {
        const run = () => getDoc(c, id).then(next, e => onErr && onErr(e));
        run(); return watch(c, run);
      }
    };
  }
  function collRef(c) {
    return {
      doc: id => docRef(c, id),
      add: async d => { const id = rid(); await setDoc(c, id, d); return { id }; },
      onSnapshot(next, onErr) {
        // A failed load (weak signal, an expired sign-in) is tried again a few times before it counts as an error.
        const run = async (tries = 0) => {
          if (!inflight[c]) { const p = sb.from('docs').select('id,data').eq('collection', c).then(r => r, e => ({ error: e })); inflight[c] = p; p.then(() => { if (inflight[c] === p) delete inflight[c]; }); }
          const res = await inflight[c];
          if (res.error) {
            if (tries < 4) { if (tries === 1) { try { await sb.auth.refreshSession(); } catch (e) {} } setTimeout(() => run(tries + 1), [1000, 2500, 5000, 10000][tries]); return; }
            onErr && onErr(err(res.error, 'read_failed')); return;
          }
          next({ docs: (res.data || []).map(r => docSnap(r.id, r.data)) });
        };
        run(); return watch(c, run);
      }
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
