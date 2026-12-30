// Quarter in review: a look back at a finished quarter, shown as its own button in My plan -> Quarter view.
// It uses the same goal names as the person's current plan, so a 90-day review reads straight into the next 90 days.
// Leaders write the draft in exec/review_<quarter>_<email> (leaders only). "Share" puts a copy, without the agenda and private
// notes, in lion/<quarter>-review_<email>, which only that person and leaders can read.
// It is written to be shown to the person on a screen: where they started, what they did, what they can do now, an offer if there
// is one, then a button into the next 90 days. The agenda, private notes and unset ratings only ever show in Leader tools.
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
    .rv details.rvg{border-top:1px solid var(--line);padding:8px 0}.rv details.rvg:first-child{border-top:0}.rv details.rvg>summary{cursor:pointer;font-weight:600;padding:4px 0}
    .rvs{display:grid;grid-template-columns:20px minmax(0,1fr) auto;gap:8px;padding:6px 0;border-top:1px solid var(--line);font-size:14px}
    .rvs .m{color:var(--muted);font-size:13px;text-align:right}.rvs .y{color:var(--good);font-weight:700}
    .rvr{border-top:1px solid var(--line);padding:12px 0}.rvr:first-of-type{border-top:0}.rvr .top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
    body.ssnav .seg [data-qrev]{flex:1;white-space:normal;line-height:1.15;padding:6px 10px;font-size:13px}
    .rh{background:#1f3864;color:#fff;border-radius:16px;padding:clamp(22px,4vw,44px);margin:12px 0 26px}
    .rh h3{font-family:var(--f-display);font-weight:700;font-size:clamp(30px,5vw,50px);line-height:1.08;margin:0 0 10px;color:#fff;text-wrap:balance}
    .rh p{font-size:clamp(16px,1.7vw,19px);line-height:1.5;margin:0;max-width:60ch;color:#e3e9f4}
    .rh .jump{display:flex;align-items:flex-end;gap:clamp(14px,3vw,34px);margin-top:28px}.rh .jump>div{min-width:0}
    .rh .n{font-family:var(--f-display);font-weight:700;line-height:.9;font-variant-numeric:tabular-nums}.rh .n0{font-size:clamp(44px,7vw,72px);color:#a9b8d3}.rh .n1{font-size:clamp(88px,15vw,160px);color:#f2b33d}
    .rh .cap{font-size:15px;margin-top:8px;color:#e3e9f4}.rh .arr{flex:1;max-width:240px;height:clamp(50px,8vw,84px);margin-bottom:26px}
    .rv .rt{font-family:var(--f-display);font-weight:700;font-size:clamp(22px,2.6vw,30px);color:var(--navy);margin:34px 0 12px;text-wrap:balance}
    .rj{border-left:3px solid var(--sun);margin-left:8px;padding:0 0 22px 24px;position:relative}.rj:last-child{padding-bottom:4px}
    .rj:before{content:'';position:absolute;left:-10px;top:4px;width:17px;height:17px;border-radius:50%;background:var(--sun);border:3px solid var(--bg);box-sizing:border-box}
    .rj h4{font-family:var(--f-display);font-size:21px;margin:0;color:var(--navy)}.rj ul{padding:0;list-style:none;margin:8px 0 0}.rj li{font-size:16px;margin:9px 0;line-height:1.5;max-width:68ch}
    .rq{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:22px;margin:30px 0}.rq figure{margin:0;border-top:3px solid var(--sun);padding-top:12px}
    .rq blockquote{margin:0;font-family:var(--f-display);font-weight:600;font-size:22px;line-height:1.28;color:var(--navy);text-wrap:balance}.rq figcaption{margin-top:8px;color:var(--muted);font-size:14px}
    .rw{columns:3 250px;column-gap:28px;list-style:none;padding:0!important;margin:0!important}.rw li{break-inside:avoid;margin:0!important;padding:7px 0 7px 26px;position:relative;font-size:15px}
    .rw li:before{content:'\\2713';position:absolute;left:2px;color:var(--good);font-weight:700}
    .ro{background:var(--hi);border-radius:16px;margin:36px 0 18px}.ro>summary{cursor:pointer;list-style:none;padding:24px 28px;font-family:var(--f-display);font-weight:700;font-size:24px;color:var(--navy);border-radius:16px}.ro>summary::-webkit-details-marker{display:none}
    .ro>summary:after{content:' \\2192';color:var(--warn)}.ro[open]>summary{padding-bottom:0;font-size:17px}.ro[open]>summary:after{content:''}
    .ro .in{padding:6px 28px 28px}.ro .in p{margin:8px 0 0;font-size:17px;line-height:1.5;max-width:60ch}.ro .in p.big{font-family:var(--f-display);font-weight:700;font-size:clamp(28px,4.4vw,42px);line-height:1.12;color:var(--navy)}
    .rv button.rgo{display:block;width:100%;min-height:60px;border:0;border-radius:14px;background:#1f3864;color:#fff;font-family:var(--f-display);font-weight:700;font-size:22px;padding:16px 20px;cursor:pointer;margin:18px 0}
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
    if (can) h += `<div class="rvb"><p class="note">${shared ? `Shared with ${esc(first)} ${esc(new Date(shared.sharedAt).toLocaleDateString('en-US', {month: 'short', day: 'numeric'}))}. Changes you make here stay in your draft until you share again.` : `Draft. Only leaders and your business coach can open this until you share it. To show it on your screen, switch to Their view: the agenda and your notes are hidden there.`}${msg ? ` <b role="status">${esc(msg)}</b>` : ''}</p>
        <button class="ghost" type="button" data-rvedit>${ed ? 'Done editing' : 'Edit the words'}</button><button class="act" type="button" data-rvshare>${shared ? 'Share the changes' : 'Share with ' + esc(first)}</button></div>`;
    const box = (k, l, hint, n) => `<div class="wk"><div class="k">${l}</div><p class="note" style="margin:2px 0 4px">${hint}</p><textarea data-rv="${k}" rows="${n || Math.max(2, lines(r[k]).length + 1)}" aria-label="${l}">${esc(r[k] || '')}</textarea></div>`;
    if (ed) h += box('title', 'Headline', 'The first thing on the page.', 2) + box('intro', 'Opening line', 'One or two sentences under the headline.', 3)
      + box('story', 'Their 90 days', 'One moment per line. Start a stretch of time with ## and put its dates after a |', 16) + box('said', 'What people said', 'One per line, name first. Example: Gary: Great work')
      + box('offer', 'One more thing', 'Stays closed until you tap it. The first line is the big one. Leave it empty to hide it.', 4);
    else {
      h += `<section class="rh"><h3>${esc(r.title || first + ', look how far you\u2019ve come')}</h3>${r.intro ? `<p>${esc(r.intro)}</p>` : ''}
        ${it.length ? `<div class="jump"><div><div class="n n0">0</div><div class="cap">Day 1</div></div><svg class="arr" viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden="true"><path d="M4 74C80 72 130 52 194 8" fill="none" stroke="#f2b33d" stroke-width="4" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><div><div class="n n1">${done}</div><div class="cap">skills signed off, 90 days in</div></div></div>` : ''}</section>`;
      const st = []; lines(r.story).forEach(l => { const m = /^#+\s*([^|]+)(?:\|(.+))?$/.exec(l); if (m) st.push({t: m[1].trim(), w: (m[2] || '').trim(), i: []}); else { if (!st.length) st.push({t: '', w: '', i: []}); st[st.length - 1].i.push(l); } });
      h += st.length ? `<h3 class="rt">Your 90 days</h3>${st.map(x => `<div class="rj">${x.t ? `<h4>${esc(x.t)}</h4>` : ''}${x.w ? `<div class="note">${esc(x.w)}</div>` : ''}<ul>${x.i.map(y => `<li>${bold(y)}</li>`).join('')}</ul></div>`).join('')}`
        : `<h3 class="rt">What you accomplished</h3><div class="wk">${list(r, 'wins', false)}</div>`;
      const qs = lines(r.said).map(l => /^([^:]{2,60}):\s*(.+)$/.exec(l)).filter(Boolean);
      if (qs.length) h += `<div class="rq">${qs.map(m => `<figure><blockquote>\u201c${esc(m[2].replace(/^["\u201c]|["\u201d]$/g, ''))}\u201d</blockquote><figcaption>${esc(m[1])}</figcaption></figure>`).join('')}</div>`;
      if (done) h += `<h3 class="rt">${done} skills you have signed off</h3><ul class="rw">${it.filter(i => i[2]).map(i => `<li>${esc(i[0])}</li>`).join('')}</ul>`;
    }
    if (ed) h += `<div class="wk"><h3>What ${esc(first)} can explain now</h3>${list(r, 'whyYes', ed, 'Can explain')}<div class="k" style="margin-top:10px">Still building</div>${list(r, 'whyNext', ed, 'Still building')}</div>`;
    else if (lines(r.whyYes).length) h += `<h3 class="rt">And you can explain why</h3><ul class="rw">${lines(r.whyYes).map(x => `<li>${bold(x)}</li>`).join('')}</ul>`;
    // Ratings: pickers in Leader tools. On the page itself, only what has been decided.
    const rated = (r.rate || []).filter(x => x.r);
    if (can) h += `<div class="wk"><h3>How the quarter went</h3><p class="note" style="margin:0">Each rating shows on ${esc(first)}'s page once you pick it.</p>${(r.rate || []).map((x, k) => `<div class="rvr"><div class="top"><b>${esc(x.name)}</b><select data-rvrate="${k}" aria-label="Rating: ${esc(x.name)}"><option value="">Pick a rating</option>${RATE.map(o => `<option${o === x.r ? ' selected' : ''}>${o}</option>`).join('')}</select></div>
        ${ed ? `<textarea data-rvev="${k}" rows="3" aria-label="What we saw: ${esc(x.name)}">${esc(x.ev || '')}</textarea>` : `<p style="margin:6px 0 0">${esc(x.ev || '')}</p>`}</div>`).join('')}
        <div class="rvr"><div class="top"><b>Stage on the path to Installer</b><select data-rvstage aria-label="Stage"><option value="">Pick a stage</option>${STAGE.map(o => `<option${o === r.stage ? ' selected' : ''}>${o}</option>`).join('')}</select></div></div></div>`;
    else if (rated.length || r.stage) h += `<h3 class="rt">How the quarter went</h3><div class="wk">${rated.map(x => `<div class="rvr"><div class="top"><b>${esc(x.name)}</b><span class="pill ${x.r === 'Met' ? 'good' : x.r === 'Partially Met' ? 'warn' : 'bad'}">${esc(x.r)}</span></div><p style="margin:6px 0 0">${esc(x.ev || '')}</p></div>`).join('')}${r.stage ? `<div class="rvr"><div class="top"><b>Stage on the path to Installer</b><span class="pill good">${esc(r.stage)}</span></div></div>` : ''}</div>`;
    const det = (k, t, body) => `<details class="rvg" data-rvg="${k}"${open.has(k) ? ' open' : ''}><summary>${t}</summary>${body}</details>`;
    h += ed ? `<div class="wk"><h3>What to keep building</h3>${list(r, 'build', ed, 'What to keep building')}</div><div class="wk"><h3>Next 90 days</h3>${list(r, 'next', ed, 'Next 90 days')}</div>`
      : `<div class="wk" style="margin-top:26px">${lines(r.build).length ? det('build', 'What we keep building', list(r, 'build', false)) : ''}${it.length ? det('all', `The full checklist: ${done} of ${it.length}`, (r.groups || []).map(g => `<div class="k" style="margin-top:12px">${esc(g.name)} &middot; ${g.items.filter(i => i[2]).length} of ${g.items.length}</div>${g.items.map(row).join('')}`).join('') + weeks(r)) : ''}</div>`;
    const of = lines(r.offer);
    if (!ed && of.length) h += `<details class="ro" data-rvg="offer"${open.has('offer') ? ' open' : ''}><summary>One more thing</summary><div class="in"><p class="big">${esc(of[0])}</p>${of.slice(1).map(x => `<p>${esc(x)}</p>`).join('')}</div></details>`;
    if (!ed) h += '<button class="rgo" type="button" data-pq="1">See your next 90 days &rarr;</button>';
    if (can) h += `<div class="wk"><h3>Agenda for the review <span class="note" style="font-weight:400">only in Leader tools, never shared</span></h3>${list(draft, 'agenda', ed, 'Agenda')}
        <div class="k" style="margin-top:12px">Your notes, not shared</div><textarea data-rv="priv" rows="4" aria-label="Your notes, not shared">${esc(draft.priv || '')}</textarea></div>`;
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
  window.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-pq]')) V.qr = '';
    // "One more thing" is a surprise: moving to another page or view always closes it again.
    if (e.target.closest && e.target.closest('[data-pq],[data-qrev],[data-asedit],[data-astab],[data-assub],[data-lpick],nav button')) open.delete('offer');
    if (e.target.closest && e.target.closest('.rgo')) setTimeout(() => { const s = document.querySelector('#meView .seg'); (s || document.body).scrollIntoView({block: 'start'}); }, 0); }, true);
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
