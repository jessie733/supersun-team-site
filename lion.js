// Lion Meeting (Leaders -> Lion Meeting) and "% to goal" (My plan -> Week by week).
// One page per week (Mon-Sun, meeting on Friday). For each person: what was on the docket and what got done,
// % to goal on each of their goals, then the 5 questions. Notes are saved per person per week in lion/<week>_<email>.
(() => {
  const css = document.createElement('style');
  css.textContent = `
  #lionView .lhd{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:10px 0}
  #lionView .lhd h3{margin:0;font-size:18px}
  #lionView .lsum{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 14px}
  #lionView .lsum a{display:flex;align-items:center;gap:8px;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px 12px;color:var(--ink);text-decoration:none;font-weight:600}
  #lionView details.lp{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px 16px;margin:0 0 14px}
  #lionView details.lp > summary{cursor:pointer;display:flex;flex-wrap:wrap;align-items:center;gap:10px;list-style:none}
  #lionView details.lp > summary::-webkit-details-marker{display:none}
  #lionView details.lp > summary h3{margin:0;font-size:18px}
  #lionView .lq{border-top:1px solid var(--line);margin-top:12px;padding-top:10px}
  #lionView .lq h4{margin:0 0 6px;font-size:15px}
  #lionView .lq textarea{width:100%;box-sizing:border-box;min-height:58px;font:inherit;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg)}
  #lionView .lq ul{margin:4px 0 8px;padding-left:20px}
  #lionView .lq li{margin:2px 0}
  #lionView .saved{font-size:12px;color:var(--muted);margin-left:6px}
  .gpct{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}
  .gpct:last-child{border-bottom:0}
  .gpct .gt{font-weight:600}
  .gpct .bar{grid-column:1/-1;position:relative;height:10px;border-radius:5px;background:var(--bg);border:1px solid var(--line);overflow:hidden}
  .gpct .bar i{position:absolute;left:0;top:0;bottom:0;background:var(--navy)}
  .gpct .bar b{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--sun)}
  .gpct .gs{grid-column:1/-1;font-size:13px;color:var(--muted)}
  .gpct .ok{color:#1e7b3a;font-weight:700}
  .gpct .behind{color:#b3261e;font-weight:700}
  `;
  document.head.appendChild(css);

  const ymd = t => new Date(t).toISOString().slice(0, 10);
  const monOf = t => { const wd = (new Date(t).getUTCDay() + 6) % 7; return t - wd * DAY; };
  const short = (s, n) => s.length > n ? s.slice(0, n - 2) + '...' : s;
  let LION = {}, lionSub = false, saveT = {}, savedAt = {};

  // ---- % to goal: tasks done vs tasks in the goal, and how many should be done by a date.
  function goalStats(g, by){
    const ts = allTasks().filter(t => t.goal === g.id && !t.repeat && tDue(t) != null);
    const done = ts.filter(isDone).length, dueBy = ts.filter(t => tDue(t) <= by).length;
    const lateOpen = ts.filter(t => tDue(t) <= by && tDue(t) < today0() && !isDone(t));
    return {n: ts.length, done, dueBy, lateOpen, pct: ts.length ? Math.round(done / ts.length * 100) : 0, exp: ts.length ? Math.round(dueBy / ts.length * 100) : 0};
  }
  function goalRows(p, by, inWeek){
    const gs = allGoals().filter(g => g.owner === p && gS(g) != null && gS(g) <= by + 7 * DAY && (gE(g) ?? gS(g)) >= by - 7 * DAY && g.status !== 'Done')
      .map(g => ({g, s: goalStats(g, by)})).filter(x => x.s.n);
    if (!gs.length) return '';
    return gs.map(({g, s}) => {
      const behind = s.lateOpen.length;
      const st = behind ? `<span class="behind">Behind: ${behind} task${behind === 1 ? '' : 's'} past due</span>` : `<span class="ok">On track</span>`;
      return `<div class="gpct"><span class="gt">${esc(short(g.text, 90))}</span><span><b>${s.pct}%</b></span>
        <div class="bar" role="img" aria-label="${s.pct}% done, ${s.exp}% planned by ${md(by)}"><i style="width:${s.pct}%"></i><b style="left:calc(${s.exp}% - 1px)"></b></div>
        <div class="gs">${s.done} of ${s.n} tasks done &middot; ${s.exp}% planned by ${md(by)} &middot; ${st}${gE(g) ? ' &middot; ends ' + md(gE(g)) : ''}</div></div>`; }).join('');
  }
  // Used by My plan -> Week by week.
  window.ssGoalPctHtml = p => { const h = goalRows(p, today0()); return h ? `<div class="wk"><h3>% to goal</h3><p class="note" style="margin:0 0 4px">The yellow line is where the plan says you should be today. Reviewed every week at the Lion Meeting.</p>${h}</div>` : ''; };

  // ---- one person's week
  function weekFor(p, s){
    const e = s + 6 * DAY, em = idOf(p), daily = ((em && PROG[em]) || {}).daily || {};
    const all = allTasks().filter(t => t.owner === p);
    const one = all.filter(t => !t.repeat && tDue(t) != null && tDue(t) >= s && tDue(t) <= e).sort((a, b) => tDue(a) - tDue(b));
    const repOn = window.ssRepOn || (() => false);
    const reps = all.filter(t => t.repeat && !t.done).map(t => {
      let n = 0, d = 0; for (let x = s; x <= e; x += DAY) if (repOn(t.repeat, tDue(t), x, t.until)){ n++; if ((daily[ymd(x)] || {})[t.id]) d++; }
      return {t, n, d}; }).filter(r => r.n);
    const older = all.filter(t => !t.repeat && tDue(t) != null && tDue(t) < s && !isDone(t));
    const nextT = all.filter(t => !t.repeat && tDue(t) != null && tDue(t) > e && tDue(t) <= e + 7 * DAY).sort((a, b) => tDue(a) - tDue(b));
    const total = one.length + reps.reduce((a, r) => a + r.n, 0), done = one.filter(isDone).length + reps.reduce((a, r) => a + r.d, 0);
    return {em, one, reps, older, nextT, total, done, pct: total ? Math.round(done / total * 100) : null};
  }
  const meter = (d, n) => n ? `<span class="sumbar"><span class="meter"><i style="width:${Math.round(d / n * 100)}%"></i></span>${d} of ${n} done (${Math.round(d / n * 100)}%)</span>` : '<span class="note">Nothing on the docket</span>';

  const Q = [['wins', '2. Successes', 'Wins to acknowledge'], ['issues', '3. Issues', "What's stuck or hard"], ['opps', '4. Opportunities', "What's emerging"], ['next', '5. Next week', 'Top priorities for next week'], ['adjust', 'Adjustments', 'Dates moved, tasks added or dropped, help needed']];
  const docId = (wk, p) => wk + '_' + (idOf(p) || p);

  window.renderLion = function(el){
    if (!lionSub && DB){ lionSub = true; DB.collection('lion').onSnapshot(sn => { LION = {}; sn.docs.forEach(d => { LION[d.id] = d.data(); });
      const a = document.activeElement; if (V.view === 'lion' && !(a && a.closest && a.closest('#lionView textarea'))) window.renderLion($('lionView')); }, () => {}); }
    const s = V.lionWk ? D(V.lionWk) : monOf(today0()), e = s + 6 * DAY, wk = ymd(s), fri = s + 4 * DAY, cur = s === monOf(today0());
    const ideas = (window.ssIdeasAll && window.ssIdeasAll()) || {};
    const people = POS.filter(p => p && idOf(p));
    const W = people.map(p => [p, weekFor(p, s)]);
    let h = `<div class="lhd"><button class="link" type="button" data-lwk="-1" aria-label="Previous week">&larr;</button><h3>Week of ${md(s)} - ${md(e)}</h3>
      <button class="link" type="button" data-lwk="1" aria-label="Next week">&rarr;</button>${cur ? '<span class="pill warn">This week</span>' : '<button class="link" type="button" data-lwk="0">Back to this week</button>'}</div>
      <p class="note" style="margin:0 0 8px">Lion Meeting on Friday ${md(fri)}. For each person: 1. Last week, what got done &middot; % to goal &middot; 2. Successes &middot; 3. Issues &middot; 4. Opportunities &middot; 5. Next week. Notes save as you type.</p>`;
    h += `<div class="lsum">${W.map(([p, w]) => `<a href="#lp-${esc(idOf(p))}" data-ljump="${esc(idOf(p))}">${esc(p)} ${w.pct == null ? '<span class="note">no tasks</span>' : `<span class="pill ${w.pct >= 80 ? 'good' : w.pct >= 50 ? 'warn' : 'bad'}">${w.pct}%</span>`}</a>`).join('')}</div>`;
    h += W.map(([p, w]) => {
      const n = LION[docId(wk, p)] || {}, canEd = EDIT && !COACH;
      const lionIdeas = (((ideas[w.em] || {}).items) || []).filter(i => i.lion && i.status !== 'Done' && i.status !== 'Dropped');
      const li = k => lionIdeas.filter(i => k === 'issues' ? i.kind === 'issue' : i.kind !== 'issue');
      let c = `<details class="lp" id="lp-${esc(w.em)}" open><summary><h3>${esc(p)}</h3>${meter(w.done, w.total)}${w.older.length ? `<span class="pill bad">${w.older.length} overdue from before</span>` : ''}</summary>`;
      // 1. Last week
      c += `<div class="lq"><h4>1. Last week: what was on the docket, what got done</h4>`;
      c += w.one.length ? w.one.map(t => taskRow(t, canEd)).join('') : '<div class="note">No one-time tasks were due this week.</div>';
      if (w.reps.length) c += `<ul>${w.reps.map(r => `<li>${esc(r.t.text)}: <b>${r.d} of ${r.n}</b> ${r.n === 1 ? 'day' : 'days'} checked off</li>`).join('')}</ul>`;
      if (w.older.length) c += `<div class="note" style="margin-top:6px;font-weight:700;color:var(--ink)">Still open from earlier weeks</div>` + w.older.map(t => taskRow(t, canEd)).join('');
      const open = w.one.filter(t => !isDone(t)).concat(w.older);
      if (canEd && open.length) c += `<div class="btns" style="margin-top:8px"><button class="ghost" type="button" data-lmove="${esc(p)}">Move ${open.length} unfinished task${open.length === 1 ? '' : 's'} to next week</button></div>`;
      c += `</div>`;
      const gr = goalRows(p, e);
      c += `<div class="lq"><h4>% to goal</h4>${gr || '<div class="note">No goals with tasks this week.</div>'}${gr ? '<p class="note" style="margin:4px 0 0">Bar = done. Yellow line = where the plan says they should be by Sunday. Behind? Decide the adjustment below.</p>' : ''}</div>`;
      Q.forEach(([k, l, ph]) => {
        c += `<div class="lq"><h4>${l}<span class="saved" data-lsaved="${esc(docId(wk, p))}|${k}">${savedAt[docId(wk, p) + '|' + k] ? 'Saved' : ''}</span></h4>`;
        if (k === 'issues' || k === 'opps'){ const its = li(k); if (its.length) c += `<div class="note">From ${esc(p)}'s Idea log:</div><ul>${its.map(i => `<li>${esc(i.text)}${i.note ? ` <span class="note">(${esc(short(i.note, 120))})</span>` : ''}</li>`).join('')}</ul>`; }
        if (k === 'next' && w.nextT.length) c += `<div class="note">On the docket for next week:</div><ul>${w.nextT.map(t => `<li>${esc(t.text)} <span class="note">(${md(tDue(t))})</span></li>`).join('')}</ul>`;
        c += canEd ? `<textarea data-lnote="${esc(docId(wk, p))}" data-lk="${k}" data-lp="${esc(p)}" placeholder="${esc(ph)}" aria-label="${esc(p)}: ${esc(l)}">${esc(n[k] || '')}</textarea>` : (n[k] ? `<div style="white-space:pre-wrap">${esc(n[k])}</div>` : '<div class="note">Nothing noted.</div>');
        c += `</div>`; });
      return c + `</details>`; }).join('');
    if (!W.length) h += '<div class="empty">No one is on the team list yet.</div>';
    el.innerHTML = h;
  };

  document.addEventListener('click', async e => {
    const w = e.target.closest('[data-lwk]');
    if (w){ const k = +w.dataset.lwk, s = V.lionWk ? D(V.lionWk) : monOf(today0()); V.lionWk = k === 0 ? '' : ymd(s + k * 7 * DAY); saveV(); renderMe(); return; }
    const j = e.target.closest('[data-ljump]');
    if (j){ e.preventDefault(); const t = document.getElementById('lp-' + j.dataset.ljump); if (t){ t.open = true; t.scrollIntoView({behavior: 'smooth', block: 'start'}); } return; }
    const m = e.target.closest('[data-lmove]');
    if (m && EDIT){
      const p = m.dataset.lmove, s = V.lionWk ? D(V.lionWk) : monOf(today0()), wk = weekFor(p, s), e7 = s + 7 * DAY;
      const open = wk.one.filter(t => !isDone(t)).concat(wk.older);
      if (m.dataset.sure !== '1'){ m.dataset.sure = '1'; m.textContent = `Move ${open.length} to the week of ${md(e7)}? Tap again`; return; }
      m.disabled = true; m.textContent = 'Moving...';
      for (const t of open){ const nd = ymd(Math.max(tDue(t) + 7 * DAY, e7)); try { await DB.collection(t._c).doc(t.id).update(t.due ? {due: nd} : {week: nd}); } catch(err){} }
      renderMe(); }
  });
  document.addEventListener('input', e => {
    const t = e.target.closest('[data-lnote]'); if (!t || !EDIT) return;
    const id = t.dataset.lnote, k = t.dataset.lk, p = t.dataset.lp, key = id + '|' + k;
    const doc = Object.assign({week: id.split('_')[0], person: p}, LION[id] || {}); doc[k] = t.value; doc.upd = new Date().toISOString(); doc.by = ME_ID; LION[id] = doc;
    clearTimeout(saveT[key]); saveT[key] = setTimeout(async () => {
      const lab = document.querySelector(`[data-lsaved="${CSS.escape(key)}"]`);
      try { await DB.collection('lion').doc(id).set(LION[id]); savedAt[key] = 1; if (lab) lab.textContent = 'Saved'; }
      catch(err){ if (lab) lab.textContent = 'Not saved. Check your connection.'; } }, 700);
  });
})();
