// Team > Goals: one card per person with the goals they're working on now and how far along each is.
// The detailed week-by-week timeline (the old Goals view) is folded into "Detailed timeline" below the cards.
(() => {
  const css = document.createElement('style');
  css.textContent = `
  #goalsPeople{margin-top:14px}
  #goalsPeople .gptop{background:var(--panel);border:1px solid var(--line);border-left:4px solid var(--sun);border-radius:10px;padding:12px 16px;margin-bottom:14px}
  #goalsPeople .gptop h3{margin:0 0 6px;font-size:15px}
  #goalsPeople .gptop ul{margin:0;padding-left:18px} #goalsPeople .gptop li{margin:3px 0}
  #goalsPeople .gpgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px}
  #goalsPeople .gpcard{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px 16px}
  #goalsPeople .gphd{display:flex;align-items:center;gap:10px;margin-bottom:8px}
  #goalsPeople .gpav{width:36px;height:36px;border-radius:50%;background:var(--navy);color:var(--panel);display:flex;align-items:center;justify-content:center;font-weight:700;flex:none}
  #goalsPeople .gphd h3{margin:0;font-size:17px;flex:1}
  #goalsPeople .gpall{font-size:22px;font-weight:800;color:var(--navy)}
  #goalsPeople .gpg{padding:9px 0;border-top:1px solid var(--line)}
  #goalsPeople .gpg .t{font-weight:600;font-size:14px;line-height:1.35;margin:4px 0 6px}
  #goalsPeople .gpbar{height:10px;border-radius:6px;background:var(--bg);overflow:hidden;border:1px solid var(--line)}
  #goalsPeople .gpbar i{display:block;height:100%;border-radius:6px}
  #goalsPeople .gps{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;color:var(--muted);margin-top:4px}
  #goalsPeople .gps b{color:var(--ink)}
  #goalsPeople .ok{color:var(--good);font-weight:700} #goalsPeople .bh{color:var(--bad);font-weight:700}
  #goalsPeople .none{color:var(--muted);font-size:14px;padding:6px 0}
  #ganttWrap{margin-top:18px} #ganttWrap>summary{cursor:pointer;font-weight:700;color:var(--navy);padding:8px 0}
  `;
  document.head.appendChild(css);
  const gv = document.getElementById('goalsView');
  if (!gv) return;
  // Fold the old timeline into a closed "Detailed timeline" section, and put the people cards on top.
  const wrap = document.createElement('details'); wrap.id = 'ganttWrap';
  wrap.innerHTML = '<summary>Detailed timeline: every goal, week by week</summary>';
  [...gv.children].forEach(c => { if (c.tagName !== 'H2') wrap.appendChild(c); });
  const h2 = gv.querySelector('h2'); if (h2) h2.textContent = "What everyone's working toward";
  const top = document.createElement('div'); top.id = 'goalsPeople';
  gv.appendChild(top); gv.appendChild(wrap);
  // Leaders' tools (add goal, people & positions) open the timeline so the editor is visible.
  wrap.addEventListener('click', e => { if (e.target.closest('#addGoal')) wrap.open = true; });

  const short = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  function stats(g){
    const ts = allTasks().filter(t => t.goal === g.id && !t.repeat && tDue(t) != null);
    if (!ts.length){ const p = Math.max(0, Math.min(100, num(g.progress) || (g.status === 'Done' ? 100 : 0))); return {n: 0, done: 0, pct: p, late: 0}; }
    const done = ts.filter(isDone).length, late = ts.filter(t => !isDone(t) && tDue(t) < today0()).length;
    return {n: ts.length, done, pct: Math.round(done / ts.length * 100), late};
  }
  function current(g){
    if (g.archived || !g.owner) return false;
    const s = gS(g), e = gE(g) ?? s, t = today0();
    if (s == null) return g.status !== 'Done';
    return s <= t + 100 * DAY && e >= t - 14 * DAY;
  }
  function render(){
    if (!top.isConnected) return;
    const gs = (typeof GOALS !== 'undefined' ? GOALS : []).filter(current);
    const people = [...new Set((POS || []).filter(p => gs.some(g => g.owner === p)).concat(gs.map(g => g.owner)))];
    const topG = (typeof GOALS !== 'undefined' ? GOALS : []).filter(g => g.top && !g.archived);
    let h = `<p class="note" style="max-width:85ch;margin:0 0 12px">Everyone's goals for this quarter and how far along each one is. Progress is the share of a goal's steps that are checked off.</p>`;
    if (topG.length) h += `<div class="gptop"><h3>Where we're all headed</h3><ul>${topG.map(g => `<li>${esc(g.text)}</li>`).join('')}</ul></div>`;
    if (!people.length){ top.innerHTML = h + '<div class="empty">No goals for this quarter yet.</div>'; return; }
    h += `<div class="gpgrid">${people.map(p => {
      const mine = gs.filter(g => g.owner === p).sort((a, b) => (gS(a) ?? 0) - (gS(b) ?? 0)).map(g => ({g, s: stats(g)}));
      const all = mine.length ? Math.round(mine.reduce((a, x) => a + x.s.pct, 0) / mine.length) : 0;
      return `<div class="gpcard"><div class="gphd"><span class="gpav" aria-hidden="true">${esc(p[0] || '?')}</span><h3>${esc(p)}<div class="note" style="font-weight:400">${mine.length} goal${mine.length === 1 ? '' : 's'} this quarter</div></h3><span class="gpall" aria-label="${all}% overall">${all}%</span></div>
        ${mine.map(({g, s}) => `<div class="gpg"><span class="chip" style="background:${AREA[g.area] || 'var(--muted)'}">${esc(g.area || '')}</span>
          <div class="t">${esc(short(g.text, 120))}</div>
          <div class="gpbar" role="img" aria-label="${s.pct}% done"><i style="width:${Math.max(s.pct, 2)}%;background:${AREA[g.area] || 'var(--good)'}"></i></div>
          <div class="gps"><span><b>${s.pct}%</b>${s.n ? ` · ${s.done} of ${s.n} steps` : ''}${gE(g) ? ' · ends ' + md(gE(g)) : ''}</span>${s.n ? (s.late ? `<span class="bh">${s.late} past due</span>` : '<span class="ok">On track</span>') : ''}</div></div>`).join('')}</div>`; }).join('')}</div>`;
    top.innerHTML = h;
  }
  const baseRM = renderMe;
  renderMe = function(){ const r = baseRM.apply(this, arguments); if (V.view === 'goals') render(); return r; };
  if (typeof renderGantt === 'function'){ const baseG = renderGantt; renderGantt = function(){ const r = baseG.apply(this, arguments); if (!gv.hidden) render(); return r; }; }
  window.ssRenderGoalPeople = render;
})();
