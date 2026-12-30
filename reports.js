// Field reports: log materials, request materials, report a problem, report an injury (collection "reports").
// "matlog" is a quiet log of what every job used, and what was not on the van, so leaders know what to keep on the vans.
// "materials" is a request: something needs to be brought or bought. It goes to Gabe with a phone alert; problems and injuries go to every leader. Each person sees only what they sent, and the database
// enforces that (supabase/34_field_reports.sql). The phone alert is sent by the "push" function.
(() => {
  const css = document.createElement('style');
  css.textContent = `
  .rpbtns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0;max-width:640px}
  .rpbtns button{padding:10px 6px;line-height:1.2;font-weight:600;white-space:normal}
  .rpimg{display:block;margin-top:6px}
  .rpimg img{max-width:160px;max-height:160px;width:auto;height:auto;border-radius:8px;display:block}
  .rpt{white-space:pre-wrap;overflow-wrap:anywhere}
  .rpmore summary{cursor:pointer;font-size:13px;color:var(--muted);padding:8px 0}
  #rpDlg{border:0;border-radius:12px;padding:0;width:min(480px,94vw);max-height:92dvh;background:var(--panel);color:var(--ink)}
  #rpDlg::backdrop{background:rgba(0,0,0,.45)}
  #rpDlg form{padding:16px 18px 18px;display:flex;flex-direction:column;gap:10px}
  #rpDlg h3{margin:0}
  #rpDlg label{display:flex;flex-direction:column;gap:3px;font-size:13px;color:var(--muted)}
  #rpDlg input,#rpDlg select,#rpDlg textarea{font:inherit;font-size:16px;width:100%;box-sizing:border-box}
  #rpDlg label[hidden]{display:none}
  #rpDlg textarea{min-height:88px;resize:vertical}
  #rpDlg .rp911{border:2px solid var(--sun);border-radius:8px;padding:8px 10px;font-weight:700}
  .rpit{display:grid;grid-template-columns:64px minmax(0,1fr) 40px;gap:6px;margin-top:6px}
  .rpit .rpm{grid-column:2/-1;margin:-2px 0 4px}
  .rpit button{min-height:40px;padding:0;font-size:18px}
  #rpDlg .rpck{flex-direction:row;align-items:center;gap:8px;font-size:14px;color:var(--ink)}
  #rpDlg .rpck input{width:22px;height:22px;flex:none}
  .rptop{width:100%;border-collapse:collapse;font-size:14px}
  .rptop th{text-align:right;font-weight:500;font-size:12px;color:var(--muted);padding:4px 6px}
  .rptop td{text-align:right;border-top:1px solid var(--line);padding:7px 6px;font-variant-numeric:tabular-nums}
  .rptop :is(th,td):first-child{text-align:left;overflow-wrap:anywhere;padding-left:0}
  #rpDlg .btns{display:flex;gap:8px;justify-content:flex-end}
  #rpDlg .btns button{min-height:44px}
  `;
  document.head.appendChild(css);
  const KIND = {
    matlog: {btn: 'Log materials used', title: 'Log materials used', row: 'Materials used', ask: 'What did you use?', to: 'Gabe', send: 'Save log'},
    materials: {btn: 'Request materials', title: 'Request materials', row: 'Materials request', ask: 'What do you need?', to: 'Gabe'},
    problem: {btn: 'Report a problem', title: 'Report a problem', row: 'Problem', ask: 'What is going on?', ph: 'What happened, and what you need from us', to: 'Gabe and Jessie'},
    injury: {btn: 'Report an injury', title: 'Report an injury', row: 'INJURY', ask: 'Who was hurt, and what happened?', ph: 'No time to type? Leave this blank and press Send', to: 'Gabe and Jessie'}
  };
  // Suggestions, so the same item gets the same name each time (it also learns the names this person used before).
  const COMMON = ['15A breaker', '20A breaker', '30A breaker', '50A breaker', '60A breaker', '15A AFCI breaker', '20A AFCI breaker', '20A GFCI breaker', '15A outlet', '20A outlet', 'GFCI outlet', 'Single pole switch', '3-way switch', 'Dimmer switch', 'Wall plate', 'Single gang box', 'Double gang box', 'Weatherproof box', 'Weatherproof cover', '14/2 Romex', '12/2 Romex', '10/2 Romex', '10/3 Romex', '6/3 Romex', '6 AWG THHN', '4 AWG THHN', 'Ground rod', 'Ground rod clamp', 'Wire nuts', 'Lever connectors', 'Staples', 'Conduit straps', '3/4 in EMT', '1 in EMT', '3/4 in PVC conduit', '1 in PVC conduit', 'Flexible conduit', 'Conduit connector', 'Conduit coupling', 'Recessed light', 'Smoke detector', 'Whole-home surge protector', '50A outlet', '60A disconnect'];
  // Small spelling differences count as the same item: "20 amp breakers", "20A Breaker".
  const itemKey = n => String(n).toLowerCase().replace(/(\d+)\s*(?:amps?|a)\b/g, '$1a').replace(/(\d+)\s*(?:inch(?:es)?|in|")(?=\W|$)/g, '$1in').replace(/[^a-z0-9/]+/g, ' ').trim().split(' ').map(w => w.length > 3 ? w.replace(/([^s])s$/, '$1') : w).join(' ');
  const jobTxt = r => r.jobNo ? 'Job ' + r.jobNo : r.shop ? 'Shop' : r.job;
  let RPS = [], known = null, draft = {}, kind = '', busy = false, note = '';
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
  const when = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('en-US', {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'}); };
  const who = r => (typeof MEMBERS !== 'undefined' && (MEMBERS.find(m => m.email === r.by) || {}).person) || r.byName || 'A teammate';
  const NEEDS = ['Today', 'Tomorrow', 'This week', 'No rush'], isMat = k => k === 'matlog' || k === 'materials';
  const missing = r => (Array.isArray(r.items) ? r.items : []).some(i => i.miss);
  // Logs wait in the restock list. Requests go to the top of Gabe's page; problems and injuries to every leader's.
  const forMe = r => EDIT && r.kind !== 'matlog' && (r.kind !== 'materials' || myPerson === 'Gabe');
  function toast(m){ let t = $('ntToast'); if (!t){ t = document.createElement('div'); t.id = 'ntToast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = m; t.hidden = false; clearTimeout(toast.tm); toast.tm = setTimeout(() => { t.hidden = true; }, 7000); }
  const redraw = () => { if (V.view === 'me' && (V.mt || 'today') === 'today') renderMe(); };

  // ---------------------------------------------------------------- on Today
  function row(r, act){
    const k = KIND[r.kind] || KIND.problem, u = r.file && window.ssFiles ? ssFiles.url(r.file.path) : '';
    const sub = [jobTxt(r), r.need && !r.done ? 'Needed: ' + r.need : '', when(r.at), r.done ? `${r.kind === 'matlog' ? 'Restocked' : 'Handled'} by ${r.doneName || 'a leader'}, ${when(r.done)}` : ''].filter(Boolean).map(esc).join(' &middot; ');
    return `<div class="prow${r.done ? ' isdone' : ''}"><div class="tx"><b>${esc(k.row)}${act ? ' from ' + esc(who(r)) : ''}</b><div class="rpt">${esc(r.text)}</div><div class="note">${sub}</div>
      ${r.file ? (u ? `<a class="rpimg" href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Photo with this report"></a>` : '<div class="note">Loading photo\u2026</div>') : ''}</div>
      ${act ? `<button class="${r.done ? 'link' : 'act'}" type="button" data-rpdone="${esc(r.id)}">${r.done ? 'Reopen' : r.kind === 'matlog' ? 'Restocked' : 'Handled'}</button>` : `<span class="note">${r.done ? '' : 'Sent to ' + esc(k.to)}</span>`}</div>`;
  }
  window.ssReportsHtml = () => {
    if (window.ssCoach || !ME_ID) return '';
    const by = (a, b) => (b.kind === 'injury') - (a.kind === 'injury') || String(b.at).localeCompare(String(a.at)), recent = Date.now() - 7 * 864e5;
    const open = RPS.filter(r => !r.done), mine = open.filter(forMe).sort(by), rest = EDIT ? open.filter(r => r.kind === 'matlog').sort((a, b) => missing(b) - missing(a) || by(a, b)) : [], others = EDIT ? open.filter(r => r.kind !== 'matlog' && !forMe(r)).sort(by) : [];
    const past = EDIT ? RPS.filter(r => r.done).sort((a, b) => String(b.done).localeCompare(String(a.done))) : [];
    const sent = RPS.filter(r => r.by === ME_ID && !EDIT && (!r.done || Date.parse(r.done) > recent)).sort((a, b) => String(b.at).localeCompare(String(a.at)));
    paths([...mine, ...rest, ...others, ...past.slice(0, 30), ...sent]);
    let h = mine.length ? `<div class="wk newfor" id="rpOpen"><h3>Field reports</h3>${mine.map(r => row(r, true)).join('')}</div>` : '';
    h += `<div class="rpbtns" role="group" aria-label="Send a field report">${Object.keys(KIND).map(k => `<button class="ghost" type="button" data-rpnew="${k}">${KIND[k].btn}</button>`).join('')}</div>`;
    const logs = sent.filter(r => r.kind === 'matlog'), reps = sent.filter(r => !logs.includes(r));
    if (reps.length) h += `<div class="wk"><h3>Reports I sent</h3>${reps.map(r => row(r)).join('')}</div>`;
    const more = (id, l, rs, act = true) => rs.length ? `<details class="rpmore" data-rpmore="${id}"${opened.has(id) ? ' open' : ''}><summary>${l}</summary>${rs.map(r => row(r, act)).join('')}</details>` : '';
    return h + more('logs', `Materials I logged (${logs.length})`, logs, false) + more('gabe', `Material requests with Gabe (${others.length})`, others) + more('stock', `Jobs to restock (${rest.length})`, rest) + topHtml() + more('past', `Handled field reports (${past.length})`, past.slice(0, 30));
  };
  // Leaders: what the jobs used, to decide what stays on the vans.
  function topHtml(){
    if (!EDIT) return '';
    const since = Date.now() - 90 * 864e5, T = {}, P = {}, J = new Set();
    RPS.filter(r => r.kind === 'matlog' && Date.parse(r.at) > since).forEach(r => {
      const seen = new Set(), p = P[who(r)] || (P[who(r)] = {jobs: new Set(), short: 0, shop: 0}); if (r.jobNo){ J.add(r.jobNo); p.jobs.add(r.jobNo); } if (missing(r)) p.short++; if (r.shop) p.shop++;
      (Array.isArray(r.items) ? r.items : []).forEach(i => { const k = itemKey(i.n); if (!k) return; const t = T[k] || (T[k] = {names: {}, times: 0, qty: 0, short: 0, jobs: new Set()});
        t.names[i.n] = (t.names[i.n] || 0) + 1; t.qty += +i.q || 1; if (!seen.has(k)){ seen.add(k); t.times++; if ((r.items || []).some(x => x.miss && itemKey(x.n) === k)) t.short++; } if (r.jobNo) t.jobs.add(r.jobNo); }); });
    const list = Object.values(T).sort((a, b) => b.jobs.size - a.jobs.size || b.qty - a.qty).slice(0, 50); if (!list.length) return '';
    return `<details class="rpmore" data-rpmore="top"${opened.has('top') ? ' open' : ''}><summary>Materials used, last 90 days (${J.size} job${J.size === 1 ? '' : 's'})</summary><table class="rptop"><thead><tr><th>Item</th><th>Jobs</th><th>% of jobs</th><th>Total used</th><th>Not on van</th></tr></thead><tbody>${
      list.map(t => `<tr><td>${esc(Object.entries(t.names).sort((a, b) => b[1] - a[1])[0][0])}</td><td>${t.jobs.size}</td><td>${J.size ? Math.round(t.jobs.size / J.size * 100) + '%' : ''}</td><td>${t.qty}</td><td>${t.short || ''}</td></tr>`).join('')}</tbody></table>
      <table class="rptop" style="margin-top:14px"><thead><tr><th>Who logged</th><th>Jobs</th><th>Not on van</th><th>Shop</th></tr></thead><tbody>${Object.entries(P).sort((a, b) => b[1].short - a[1].short || b[1].jobs.size - a[1].jobs.size).map(([n, p]) => `<tr><td>${esc(n)}</td><td>${p.jobs.size}</td><td>${p.short || ''}</td><td>${p.shop || ''}</td></tr>`).join('')}</tbody></table>
      <p class="note">Not on van: how many times someone needed it and it was not there. That can mean a missed restock, missing material, or something the vans don't carry yet.</p></details>`;
  }
  const opened = new Set();
  document.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.rpmore) d.open ? opened.add(d.dataset.rpmore) : opened.delete(d.dataset.rpmore); }, true);
  let signing = false;
  function paths(rs){
    if (signing || !window.ssFiles) return;
    const need = rs.map(r => r.file && r.file.path).filter(p => p && !ssFiles.url(p)); if (!need.length) return;
    signing = true; ssFiles.signUrls(need).then(() => { signing = false; if (need.some(p => ssFiles.url(p))) redraw(); }, () => { signing = false; });
  }

  // ---------------------------------------------------------------- the form
  const dlg = document.createElement('dialog'); dlg.id = 'rpDlg'; dlg.setAttribute('aria-labelledby', 'rpT'); document.body.appendChild(dlg);
  const noteAsk = d => d.shop ? 'What is it for?' : 'Note (optional)';
  const sendTxt = () => KIND[kind].send || 'Send to ' + KIND[kind].to;
  window.ssUnsentReport = () => busy || Object.values(draft).some(d => d.photo || [d.text, d.job, d.jobNo, d.note, ...d.items.map(i => i.n)].some(t => String(t || '').trim()));   // so an automatic update never loses a draft
  const D0 = () => draft[kind] || (draft[kind] = {id: newId(), text: '', job: '', photo: null, items: [{q: '1', n: '', miss: false}], jobNo: '', shop: false, need: 'Today'});
  function draw(){
    const k = KIND[kind], d = D0();
    dlg.innerHTML = `<form><h3 id="rpT">${k.title}</h3>
      ${kind === 'injury' ? '<div class="rp911">Emergency? Call 911 first, then call Gabe or Jessie.</div>' : ''}
      ${isMat(kind) ? `<label>Job number<input type="text" id="rpNo" inputmode="numeric" maxlength="40" value="${esc(d.jobNo)}"${d.shop ? ' disabled' : ''}></label>
      <label class="rpck"><input type="checkbox" id="rpShop"${d.shop ? ' checked' : ''}>For the shop, not a job</label>
      <div><div class="note">${k.ask}</div>${d.items.map((x, i) => `<div class="rpit"><input type="number" min="1" max="9999" inputmode="numeric" data-rpq="${i}" value="${esc(x.q)}" aria-label="How many, item ${i + 1}"><input type="text" list="rpList" maxlength="120" autocomplete="off" data-rpn="${i}" value="${esc(x.n)}" placeholder="${i ? 'Another item' : 'Item and size'}" aria-label="Item ${i + 1}">${d.items.length > 1 ? `<button class="ghost" type="button" data-rpx="${i}" aria-label="Remove item ${i + 1}">&times;</button>` : ''}${kind === 'matlog' ? `<label class="rpck rpm"><input type="checkbox" data-rpm="${i}"${x.miss ? ' checked' : ''}>Was not on the van</label>` : ''}</div>`).join('')}
      ${d.items.length < 40 ? '<button class="link" type="button" data-rpadd style="margin-top:8px">+ Add another item</button>' : ''}<datalist id="rpList">${names().map(n => `<option value="${esc(n)}">`).join('')}</datalist></div>
      <label><span id="rpNl">${noteAsk(d)}</span><input type="text" id="rpText" maxlength="500" value="${esc(d.text)}"></label>${kind === 'materials' ? `
      <label>When do you need it?<select id="rpNeed">${NEEDS.map(n => `<option${n === d.need ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}` : `<label>${k.ask}<textarea id="rpText" maxlength="2000" placeholder="${esc(k.ph)}">${esc(d.text)}</textarea></label>
      <label>Job or address (optional)<input type="text" id="rpJob" maxlength="200" value="${esc(d.job)}"></label>`}
      <label>Photo (optional)<input type="file" id="rpPhoto" accept="image/*"></label><div class="note" id="rpPn">${d.photo ? 'Photo added: ' + esc(d.photo.name) : ''}</div>
      <p class="status" id="rpSt" role="status">${esc(note)}</p>
      <div class="btns"><button class="ghost" type="button" data-rpclose>Cancel</button><button class="act" type="submit" id="rpSend"${busy ? ' disabled' : ''}>${busy ? 'Sending\u2026' : sendTxt()}</button></div></form>`;
  }
  const names = () => { const m = new Map(); [...RPS.filter(r => r.items).flatMap(r => r.items.map(i => i.n)), ...COMMON].forEach(n => { const k = itemKey(n); if (k && !m.has(k)) m.set(k, n); }); return [...m.values()]; };
  const keep = () => { const d = D0(); if ($('rpNo')){ d.jobNo = $('rpNo').value; d.shop = $('rpShop').checked; if ($('rpNeed')) d.need = $('rpNeed').value; dlg.querySelectorAll('[data-rpn]').forEach(x => { d.items[+x.dataset.rpn].n = x.value; }); dlg.querySelectorAll('[data-rpq]').forEach(x => { d.items[+x.dataset.rpq].q = x.value; }); dlg.querySelectorAll('[data-rpm]').forEach(x => { d.items[+x.dataset.rpm].miss = x.checked; }); } if ($('rpText')) d.text = $('rpText').value; if ($('rpJob')) d.job = $('rpJob').value; };
  const state = (b, m) => { busy = b; note = m; const s = $('rpSend'); if (s){ s.disabled = b; s.textContent = b ? 'Sending\u2026' : sendTxt(); } if ($('rpSt')) $('rpSt').textContent = m; };
  dlg.addEventListener('input', () => { keep(); if (!busy && note){ note = ''; $('rpSt').textContent = ''; } });
  dlg.addEventListener('change', e => { if (e.target.id === 'rpShop'){ const on = e.target.checked; keep(); $('rpNo').disabled = on; $('rpNl').textContent = noteAsk(D0()); } });
  dlg.addEventListener('click', e => { const x = e.target.closest('[data-rpx],[data-rpadd]'); if (!x || busy) return; keep(); const d = D0();
    if (x.dataset.rpx !== undefined) d.items.splice(+x.dataset.rpx, 1); else d.items.push({q: '1', n: '', miss: false}); draw(); const n = dlg.querySelectorAll('[data-rpn]'); n[n.length - 1].focus(); });
  dlg.addEventListener('change', e => { if (e.target.id !== 'rpPhoto') return; const f = e.target.files[0]; if (!f) return;
    if (!/^image\//.test(ssFiles.typeOf(f)) || f.size > ssFiles.MAXB){ note = 'That photo can\'t be sent. Try another one.'; $('rpSt').textContent = note; e.target.value = ''; return; }
    D0().photo = f; $('rpPn').textContent = 'Photo added: ' + f.name; });
  dlg.addEventListener('cancel', e => { if (busy) e.preventDefault(); });
  dlg.addEventListener('submit', e => { e.preventDefault(); send(); });
  window.addEventListener('popstate', () => { if (dlg.open && !busy) dlg.close(); });
  async function send(){
    if (busy) return; keep();
    const d = D0(), k = KIND[kind]; let text = d.text.trim();
    if (!text && kind === 'injury') text = 'Someone was hurt. No details yet.';
    let extra = {};
    if (isMat(kind)){
      const items = d.items.map(x => ({q: Math.min(9999, Math.max(1, Math.round(+x.q) || 1)), n: x.n.trim().replace(/\s+/g, ' '), ...(x.miss ? {miss: true} : {})})).filter(x => x.n), no = d.shop ? '' : d.jobNo.replace(/[^\w-]/g, '');
      if (!d.shop && !/\d{4}/.test(no)){ state(false, 'Add the job number this is for.'); $('rpNo').focus(); return; }
      if (!items.length){ state(false, d.photo ? 'Name the item in the photo.' : 'Add at least one item.'); dlg.querySelector('[data-rpn]').focus(); return; }
      if (d.shop && !text){ state(false, 'Say what it is for.'); $('rpText').focus(); return; }
      extra = {items, jobNo: no, shop: !!d.shop, note: text, ...(kind === 'materials' ? {need: d.need} : {})};
      text = (items.map(x => `${x.q} x ${x.n}${x.miss ? ' (not on the van)' : ''}`).join('\n') + (text ? '\nNote: ' + text : ''));
      text = text.trim().slice(0, 2000);
    }
    if (!text && d.photo) text = 'See photo.';
    if (!text){ state(false, k.ask); $('rpText').focus(); return; }
    if (!DB || !ME_ID){ state(false, 'Still connecting. Try again in a moment.'); return; }
    state(true, '');
    const ref = DB.collection('reports').doc(d.id);
    try {
      let file = d.sent;
      if (d.photo && !file){
        const uid = await ssFiles.myUid(); if (!uid) throw new Error('no user');
        const p = await ssFiles.prepare(d.photo), path = `reports/${uid}/${newId()}/${p.name.replace(/[^\w.\-]+/g, '_').slice(-80) || 'photo'}`;
        const { error } = await SS.client.storage.from(ssFiles.BUCKET).upload(path, p.blob, {contentType: p.type, upsert: false});
        if (error) throw error;
        file = d.sent = {path, name: p.name, type: p.type, size: p.blob.size};
      }
      const rep = {kind, text, job: d.job.trim(), by: ME_ID, byName: myPerson || ME_ID, at: new Date().toISOString(), done: '', ...extra, ...(file ? {file} : {})};
      // If the answer got lost on a weak signal, check whether it really did save before calling it failed.
      try { await ref.set(rep); } catch(err){ const got = await ref.get().catch(() => null); if (!got || !got.exists) throw err; }
      delete draft[kind]; state(false, ''); dlg.close(); toast(kind === 'matlog' ? 'Materials saved.' : 'Sent to ' + k.to + '.');
    } catch(err){ state(false, 'That did not send. Your words are still here: check your signal and press Send again.' + (kind === 'injury' ? ' If you can\'t get through, call Gabe or Jessie.' : '')); }
  }

  document.addEventListener('click', async e => {
    const n = e.target.closest('[data-rpnew]'), b = e.target.closest('[data-rpdone]');
    if (n){ kind = n.dataset.rpnew; note = ''; draw(); dlg.showModal(); $(isMat(kind) ? (D0().shop ? 'rpShop' : 'rpNo') : 'rpText').focus(); return; }
    if (e.target.closest('[data-rpclose]')){ if (!busy) dlg.close(); return; }
    if (!b || !EDIT) return;
    const r = RPS.find(x => x.id === b.dataset.rpdone); if (!r) return;
    b.disabled = true;
    try { await DB.collection('reports').doc(r.id).update(r.done ? {done: '', doneBy: '', doneName: ''} : {done: new Date().toISOString(), doneBy: ME_ID, doneName: myPerson || ''}); }
    catch(err){ b.disabled = false; toast('That did not save. Try again.'); }
  });

  // ---------------------------------------------------------------- live list
  (async () => {
    const db = await claude.use('db'); if (!db) return;
    db.collection('reports').onSnapshot(s => {
      RPS = s.docs.map(d => ({id: d.id, ...d.data()}));
      tell();
    }, () => {});
  })();
  function tell(){
    if (!loginsReady){ setTimeout(tell, 500); return; }
    const open = RPS.filter(r => !r.done && forMe(r));
    if (known) open.filter(r => !known.has(r.id) && r.by !== ME_ID).forEach(r => toast(r.kind === 'materials' ? `${who(r)} needs materials` : r.kind === 'injury' ? `INJURY reported by ${who(r)}` : `${who(r)} reported a problem`));
    known = new Set(RPS.map(r => r.id));
    window.ssBadges = {...(window.ssBadges || {}), reports: open.length}; document.dispatchEvent(new Event('ss:badges'));
    redraw();
  }
})();
