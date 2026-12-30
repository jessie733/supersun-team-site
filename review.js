// Quarter in review: a look back at a finished quarter, shown as its own button in My plan -> Quarter view.
// It uses the same goal names as the person's current plan, so a 90-day review reads straight into the next 90 days.
// Leaders write the draft in exec/review_<quarter>_<email> (leaders only). "Share" puts a copy, without the agenda and private
// notes, in lion/<quarter>-review_<email>, which only that person and leaders can read.
(() => {
  const Q = '2026q4', LABEL = 'Q4 2026 (Oct-Dec)', FROM = '2026-10-05', WKS = 13;
  const RATE = ['Met', 'Partially Met', 'Not Met'], STAGE = ['Support', 'Assist', 'Execute', 'Ready for Installer'];
  const DR = {}, SH = {}, subs = new Set(), open = new Set(); let editing = false, msg = '', pending = 0;
  const dId = em => 'review_' + Q + '_' + em, sId = em => Q + '-review_' + em;
  const css = document.createElement('style');
  css.textContent = `.rvb{display:flex;flex-wrap:wrap;align-items:center;gap:10px;border:1px dashed var(--line);border-radius:12px;padding:10px 14px;margin:10px 0;background:var(--panel)}
    .rvb .note{flex:1 1 240px;margin:0}.rv ul{margin:6px 0 0;padding-left:20px}.rv li{margin:5px 0;line-height:1.45}
    .rv textarea{width:100%;font:inherit;font-size:14px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink);box-sizing:border-box}
    .rv select{font:inherit;font-size:14px;padding:7px 9px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink)}
    .rv details.rvg{border-top:1px solid var(--line);padding:8px 0}.rv details.rvg>summary{cursor:pointer;font-weight:600;padding:4px 0}
    .rvs{display:grid;grid-template-columns:20px minmax(0,1fr) auto;gap:8px;padding:6px 0;border-top:1px solid var(--line);font-size:14px}
    .rvs .m{color:var(--muted);font-size:13px;text-align:right}.rvs .y{color:var(--good);font-weight:700}
    .rvr{border-top:1px solid var(--line);padding:12px 0}.rvr:first-of-type{border-top:0}.rvr .top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
    body.ssnav .seg [data-qrev]{flex:1;white-space:normal;line-height:1.15;padding:6px 10px;font-size:13px}
    @media (max-width:600px){.rvs{grid-template-columns:20px minmax(0,1fr)}.rvs .m{grid-column:2;text-align:left}}`;
  document.head.appendChild(css);
  const busy = () => { const a = document.activeElement; return !!(a && a.closest && a.closest('.rv') && /TEXTAREA|SELECT/.test(a.tagName)); };
  const draw = () => { if (V.view === 'me' && V.mt === 'quarter' && !busy()) renderMe(); };
  function sub(em){
    if (!em || !DB || subs.has(em)) return; subs.add(em);
    // Team members can't read the draft: the database refuses it and only the shared copy loads.
    DB.doc('exec/' + dId(em)).onSnapshot(s => { if (pending) return; DR[em] = s.exists ? JSON.parse(JSON.stringify(s.data())) : null; draw(); }, () => {});
    DB.doc('lion/' + sId(em)).onSnapshot(s => { SH[em] = s.exists ? JSON.parse(JSON.stringify(s.data())) : null; draw(); }, () => {});
  }
  const lines = t => String(t || '').split(/\n+/).map(x => x.trim()).filter(Boolean);
  const bold = t => { const m = /^([^:]{2,40}): (.+)$/.exec(t); return m ? `<b>${esc(m[1])}:</b> ${esc(m[2])}` : esc(t); };
  const list = (r, k, ed, hint) => ed ? `<textarea data-rv="${k}" rows="${Math.max(3, lines(r[k]).length + 1)}" aria-label="${esc(hint)}" placeholder="One per line">${esc(r[k] || '')}</textarea>`
    : lines(r[k]).length ? `<ul>${lines(r[k]).map(x => `<li>${bold(x)}</li>`).join('')}</ul>` : '<p class="note">Nothing here yet.</p>';
  const when = d => /^\d{4}-/.test(d || '') ? md(D(d)) : '';
  const row = i => { const [t, a, b] = i, ok = !!b;
    return `<div class="rvs"><span class="${ok ? 'y' : ''}" aria-hidden="true">${ok ? '&#10003;' : '&#9675;'}</span><span>${esc(t)}</span><span class="m">${ok ? (when(b) ? 'Signed off ' + when(b) : 'Signed off, no date') : a ? 'Taught ' + when(a) + ', not signed off' : 'Not started'}</span></div>`; };
  const skills = r => (r.groups || []).flatMap(g => g.items || []);
  const barRow = (name, d, n, sub2) => { const p = n ? Math.round(d / n * 100) : 0; return `<div class="gpct"><span class="gt">${esc(name)}</span><span><b>${p}%</b></span><div class="bar" role="img" aria-label="${p}% done"><i style="width:${p}%"></i></div><div class="gs">${d} of ${n} ${sub2}</div></div>`; };
  function weeks(r){
    const s0 = D(FROM), ws = Array.from({length: WKS}, (_, i) => s0 + i * 7 * DAY), it = skills(r);
    const cnt = (k, w) => it.filter(i => /^\d{4}-/.test(i[k] || '') && D(i[k]) >= w && D(i[k]) < w + 7 * DAY).length;
    const tr = (l, k) => `<tr><th scope="row" style="font-weight:600;color:var(--ink)">${l}</th>${ws.map(w => { const c = cnt(k, w); return `<td>${c ? `<span class="cnt${k === 2 ? ' ok' : ''}">${c}</span>` : ''}</td>`; }).join('')}</tr>`;
    const nd = it.filter(i => i[2] && !/^\d{4}-/.test(i[2])).length;
    return `<div class="qg"><table><thead><tr><th scope="col">Week of</th>${ws.map(w => `<th scope="col">${md(w)}</th>`).join('')}</tr></thead><tbody>${tr('Skills first taught', 1)}${tr('Skills signed off', 2)}</tbody></table></div>
      ${nd ? `<p class="note">${nd} more ${nd === 1 ? 'skill is' : 'skills are'} signed off on the checklist with no date.</p>` : ''}`;
  }
  window.ssReviewBtn = p => { const em = idOf(p); sub(em); return em && (DR[em] || SH[em]) ? `<button type="button" data-qrev="1" aria-pressed="${!!V.qr}">${LABEL}</button>` : ''; };
  window.ssReviewHtml = p => {
    const em = idOf(p); if (!V.qr || !em) return ''; const draft = DR[em], shared = SH[em], can = EDIT && !COACH && p !== myPerson && !!draft;
    const r = can ? draft : (shared || draft); if (!r) return '';
    const ed = can && editing, it = skills(r), done = it.filter(i => i[2]).length, first = String(p).split(' ')[0];
    let h = '<div class="rv">';
    if (can) h += `<div class="rvb"><p class="note">${shared ? `Shared with ${esc(first)} ${esc(new Date(shared.sharedAt).toLocaleDateString('en-US', {month: 'short', day: 'numeric'}))}. Changes you make here stay in your draft until you share again.` : `Draft. Only leaders and your business coach can open this until you share it.`}${msg ? ` <b role="status">${esc(msg)}</b>` : ''}</p>
        <button class="ghost" type="button" data-rvedit>${ed ? 'Done editing' : 'Edit the words'}</button><button class="act" type="button" data-rvshare>${shared ? 'Share the changes' : 'Share with ' + esc(first)}</button></div>`;
    else if (!shared && draft) h += `<div class="rvb"><p class="note">Draft. ${esc(first)} can't see this yet. Open Leader tools to edit, rate and share it.</p></div>`;
    h += `<div class="wk qpace"><h3>Q4 2026 in review: October 5 to December 31</h3>
        ${barRow('Learn Electrical Skills: first 90 days of the checklist', done, it.length, 'skills signed off')}
        ${(r.groups || []).map(g => barRow(g.name, g.items.filter(i => i[2]).length, g.items.length, 'signed off')).join('')}</div>`;
    h += weeks(r);
    h += `<div class="wk"><h3>What ${esc(first)} accomplished</h3>${list(r, 'wins', ed, 'What they accomplished')}</div>`;
    h += `<h3 style="margin-top:14px">Goals this quarter</h3><div class="wk"><h3>Learn Electrical Skills</h3><p class="note" style="margin:0 0 4px">Tap a phase to see every skill.</p>${(r.groups || []).map((g, k) => `<details class="rvg" data-rvg="${k}"${open.has(String(k)) ? ' open' : ''}><summary>${esc(g.name)} &middot; ${g.items.filter(i => i[2]).length} of ${g.items.length}</summary>${g.items.map(row).join('')}</details>`).join('')}</div>`;
    h += `<div class="wk"><h3>Know the Why</h3><div class="k">Can explain</div>${list(r, 'whyYes', ed, 'Can explain')}<div class="k" style="margin-top:10px">Still building</div>${list(r, 'whyNext', ed, 'Still building')}</div>`;
    h += `<div class="wk"><h3>How the quarter went</h3>${(r.rate || []).map((x, k) => `<div class="rvr"><div class="top"><b>${esc(x.name)}</b>${can ? `<select data-rvrate="${k}" aria-label="Rating: ${esc(x.name)}"><option value="">Pick a rating</option>${RATE.map(o => `<option${o === x.r ? ' selected' : ''}>${o}</option>`).join('')}</select>` : `<span class="pill ${x.r === 'Met' ? 'good' : x.r === 'Partially Met' ? 'warn' : x.r ? 'bad' : 'mute'}">${esc(x.r || 'Rated at the review')}</span>`}</div>
        ${ed ? `<textarea data-rvev="${k}" rows="3" aria-label="What we saw: ${esc(x.name)}">${esc(x.ev || '')}</textarea>` : `<p style="margin:6px 0 0">${esc(x.ev || '')}</p>`}</div>`).join('')}
        <div class="rvr"><div class="top"><b>Stage on the path to Installer</b>${can ? `<select data-rvstage aria-label="Stage"><option value="">Pick a stage</option>${STAGE.map(o => `<option${o === r.stage ? ' selected' : ''}>${o}</option>`).join('')}</select>` : `<span class="pill mute">${esc(r.stage || 'Set at the review')}</span>`}</div></div></div>`;
    h += `<div class="wk"><h3>What to keep building</h3>${list(r, 'build', ed, 'What to keep building')}</div>`;
    h += `<div class="wk"><h3>Next 90 days</h3>${list(r, 'next', ed, 'Next 90 days')}<p style="margin:8px 0 0"><button class="link" type="button" data-pq="1">Open the Q1 plan</button></p></div>`;
    if (can || (draft && !shared)) h += `<div class="wk"><h3>Agenda for the review <span class="note" style="font-weight:400">not shared</span></h3>${list(draft, 'agenda', ed, 'Agenda')}
        <div class="k" style="margin-top:12px">Your notes, not shared</div><textarea data-rv="priv" rows="4" aria-label="Your notes, not shared"${can ? '' : ' disabled'}>${esc(draft.priv || '')}</textarea></div>`;
    return h + '</div>';
  };
  async function save(em){ pending++; msg = 'Saving...'; DR[em].upd = new Date().toISOString();
    try { await DB.doc('exec/' + dId(em)).set(DR[em]); msg = 'Saved.'; } catch(err){ msg = 'That did not save. Check your connection.'; }
    pending--; const s = document.querySelector('.rvb [role=status]'); if (s) s.textContent = msg; else draw(); }
  document.addEventListener('change', e => { const t = e.target; if (!t.closest || !t.closest('.rv') || !EDIT || COACH) return;
    const em = idOf(V.me), r = DR[em]; if (!r) return; const d = t.dataset;
    if (d.rv) r[d.rv] = t.value; else if (d.rvev !== undefined) r.rate[+d.rvev].ev = t.value; else if (d.rvrate !== undefined) r.rate[+d.rvrate].r = t.value; else if (d.rvstage !== undefined) r.stage = t.value; else return;
    save(em); });
  document.addEventListener('toggle', e => { const d = e.target; if (!d.dataset || d.dataset.rvg === undefined) return; d.open ? open.add(d.dataset.rvg) : open.delete(d.dataset.rvg); }, true);
  // Leaving the review for a plan quarter: runs before the app's own handler draws the page.
  window.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-pq]')) V.qr = ''; }, true);
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-qrev]')){ V.qr = Q; msg = ''; saveV(); renderMe(); return; }
    if (e.target.closest('[data-rvedit]')){ editing = !editing; msg = ''; renderMe(); return; }
    const b = e.target.closest('[data-rvshare]'); if (!b || !EDIT || COACH) return;
    const em = idOf(V.me), r = DR[em]; if (!r) return;
    if (!confirm(`Share this review with ${V.me}? They will see it in My plan. The agenda and your notes stay private.`)) return;
    const c = JSON.parse(JSON.stringify(r)); delete c.agenda; delete c.priv; c.sharedAt = new Date().toISOString(); b.disabled = true;
    try { await DB.doc('lion/' + sId(em)).set(c); SH[em] = c; msg = 'Shared.'; } catch(err){ msg = 'That did not go through. Try again.'; }
    renderMe();
  });
})();
