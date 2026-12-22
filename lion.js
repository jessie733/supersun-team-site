// Lion Meeting: a weekly review template for one person (Leaders -> Lion Meeting, and My plan -> Lion Meetings for that person).
// The top half comes from the plan: % done this week, % to goal, what was on the docket and whether it got checked off.
// The bottom half is the meeting record. The meeting is recorded in Wave; Claude writes the notes from the recording
// into lion/<monday>_<email> = {week, person, email, summary, wins, issues, opps, next, adjust, why:{taskId: reason}, wave, upd, by}.
(() => {
  const css = document.createElement('style');
  css.textContent = `
  .lion .lhd{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:10px 0}
  .lion .lhd h3{margin:0;font-size:18px}
  .lion .lppl{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 14px}
  .lion .lppl button{font:inherit;display:flex;align-items:center;gap:8px;background:var(--panel);border:1px solid var(--line);border-radius:999px;padding:6px 14px;color:var(--ink);cursor:pointer;font-weight:600}
  .lion .lppl button[aria-pressed="true"]{background:var(--navy);color:var(--panel);border-color:var(--navy)}
  .lion .lppl .pc{font-weight:700;font-size:13px}
  .lion .lcard{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px 18px;margin:0 0 14px}
  .lion .lcard > h3{margin:0 0 10px;font-size:16px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .lion .lcard > h3 .step{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:var(--navy);color:var(--panel);font-size:13px}
  .lion .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}
  .lion .stat{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--bg)}
  .lion .stat b{display:block;font-size:26px;line-height:1.1}
  .lion .stat span{font-size:13px;color:var(--muted)}
  .lion .stat.good b{color:var(--good)} .lion .stat.bad b{color:var(--bad)} .lion .stat.warn b{color:var(--warn)}
  .lion table.dk{width:100%;border-collapse:collapse;font-size:14px}
  .lion table.dk th{text-align:left;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);padding:6px 8px;border-bottom:1px solid var(--line)}
  .lion table.dk td{padding:8px;border-bottom:1px solid var(--line);vertical-align:top}
  .lion table.dk tr:last-child td{border-bottom:0}
  .lion .st{display:inline-block;min-width:64px;text-align:center;border-radius:999px;padding:2px 8px;font-size:12px;font-weight:700}
  .lion .st.y{background:color-mix(in srgb,var(--good) 15%,transparent);color:var(--good)}
  .lion .st.n{background:color-mix(in srgb,var(--bad) 15%,transparent);color:var(--bad)}
  .lion .st.p{background:var(--bg);color:var(--muted)}
  .lion .why{color:var(--ink)} .lion .why.none{color:var(--muted);font-style:italic}
  .lion .why input{width:100%;box-sizing:border-box;font:inherit;padding:6px 8px;border:1px solid var(--line);border-radius:6px}
  .lion .qz{padding:10px 0;border-bottom:1px solid var(--line)} .lion .qz:last-child{border-bottom:0}
  .lion .qq{font-weight:700;font-size:15px;margin:6px 0 0;padding:8px 12px;border-left:3px solid var(--sun);background:var(--bg);border-radius:0 8px 8px 0}
  .lion .qa{margin-top:6px;font-size:14px}
  .lion .grp td{background:var(--bg);font-weight:700;font-size:13px}
  .lion .notes h4{margin:12px 0 4px;font-size:14px}
  .lion h4.lgrp{margin:14px 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
  .lion .lrep{display:flex;gap:10px;align-items:baseline;padding:6px 0;border-bottom:1px solid var(--line);font-size:14px}
  .lion .lwhy{margin:-2px 0 8px 34px;font-size:13px} .lion .lwhy input{width:100%;box-sizing:border-box;font:inherit;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--bg)}
  .lion .notes h4:first-child{margin-top:0}
  .lion .notes ul{margin:0 0 4px;padding-left:20px}
  .lion .notes .empty{margin:0}
  .lion .notes textarea{width:100%;box-sizing:border-box;min-height:64px;font:inherit;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg)}
  .lion .wave{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:10px 12px;border-radius:10px;background:var(--bg);border:1px dashed var(--line);font-size:14px;margin-bottom:10px}
  .lion table.dk .due{white-space:nowrap}
  @media (max-width:640px){ .lion table.dk .due{display:none} }
  .gpct{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}
  .gpct:last-child{border-bottom:0}
  .gpct .gt{font-weight:600}
  .gpct .bar{grid-column:1/-1;position:relative;height:10px;border-radius:5px;background:var(--bg);border:1px solid var(--line);overflow:hidden}
  .gpct .bar i{position:absolute;left:0;top:0;bottom:0;background:var(--navy)}
  .gpct .bar b{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--sun)}
  .gpct .gs{grid-column:1/-1;font-size:13px;color:var(--muted)}
  .gpct .ok{color:var(--good);font-weight:700}
  .gpct .behind{color:var(--bad);font-weight:700}
  .lrecap .lcard{border-color:var(--navy)}
  `;
  document.head.appendChild(css);

  const ymd = t => new Date(t).toISOString().slice(0, 10);
  const monOf = t => { const wd = (new Date(t).getUTCDay() + 6) % 7; return t - wd * DAY; };
  const short = (s, n) => s.length > n ? s.slice(0, n - 2) + '...' : s;
  let LION = {}, lionSub = false, editing = false, saveT = {};

  // ---- % to goal: tasks done vs tasks in the goal, and how many should be done by a date.
  function goalStats(g, by){
    const ts = allTasks().filter(t => t.goal === g.id && !t.repeat && tDue(t) != null);
    const done = ts.filter(isDone).length, dueBy = ts.filter(t => tDue(t) <= by).length;
    const lateOpen = ts.filter(t => tDue(t) <= by && tDue(t) < today0() && !isDone(t));
    return {n: ts.length, done, lateOpen, pct: ts.length ? Math.round(done / ts.length * 100) : 0, exp: ts.length ? Math.round(dueBy / ts.length * 100) : 0};
  }
  function goalRows(p, by){
    const gs = allGoals().filter(g => g.owner === p && gS(g) != null && gS(g) <= by + 7 * DAY && (gE(g) ?? gS(g)) >= by - 7 * DAY && g.status !== 'Done')
      .map(g => ({g, s: goalStats(g, by)})).filter(x => x.s.n);
    return gs.map(({g, s}) => {
      const behind = s.lateOpen.length;
      const st = behind ? `<span class="behind">Behind: ${behind} task${behind === 1 ? '' : 's'} past due</span>` : `<span class="ok">On track</span>`;
      return `<div class="gpct"><span class="gt">${esc(short(g.text, 90))}</span><span><b>${s.pct}%</b></span>
        <div class="bar" role="img" aria-label="${s.pct}% done, ${s.exp}% planned by ${md(by)}"><i style="width:${s.pct}%"></i><b style="left:calc(${s.exp}% - 1px)"></b></div>
        <div class="gs">${s.done} of ${s.n} tasks done &middot; ${s.exp}% planned by ${md(by)} &middot; ${st}${gE(g) ? ' &middot; ends ' + md(gE(g)) : ''}</div></div>`; }).join('');
  }
  // Quarter tab: the whole quarter at a glance. Done vs where the plan says you should be today, then each goal.
  window.ssQuarterPctHtml = (p, gs, ts, qs, qe) => {
    const t0 = today0(), one = ts.filter(t => !t.repeat && tDue(t) != null), n = one.length;
    if (!n && !gs.length) return '';
    const d = one.filter(isDone).length, by = one.filter(t => tDue(t) <= t0).length, pct = n ? Math.round(d / n * 100) : 0, exp = n ? Math.round(by / n * 100) : 0;
    const timePct = Math.max(0, Math.min(100, Math.round((t0 - qs) / (qe - qs) * 100))), gap = pct - exp;
    const st = gap >= 0 ? `<span class="ok">On pace${gap > 0 ? ': ' + gap + (gap === 1 ? ' point' : ' points') + ' ahead' : ''}</span>` : `<span class="behind">Behind by ${-gap} ${gap === -1 ? 'point' : 'points'}</span>`;
    const rows = gs.map(g => ({g, s: goalStats(g, t0)})).filter(x => x.s.n).map(({g, s}) => `<div class="gpct"><span class="gt">${esc(short(g.text, 90))}</span><span><b>${s.pct}%</b></span>
        <div class="bar" role="img" aria-label="${s.pct}% done, ${s.exp}% planned by today"><i style="width:${s.pct}%"></i><b style="left:calc(${s.exp}% - 1px)"></b></div>
        <div class="gs">${s.done} of ${s.n} tasks done &middot; should be at ${s.exp}% today &middot; ${s.lateOpen.length ? `<span class="behind">${s.lateOpen.length} past due</span>` : '<span class="ok">On track</span>'}${gE(g) ? ' &middot; ends ' + md(gE(g)) : ''}</div></div>`).join('');
    return `<div class="wk qpace"><h3>Where you are in the quarter</h3>
      <div class="gpct"><span class="gt"><b>All tasks this quarter</b></span><span><b>${pct}%</b></span>
        <div class="bar" role="img" aria-label="${pct}% done, ${exp}% planned by today"><i style="width:${pct}%"></i><b style="left:calc(${exp}% - 1px)"></b></div>
        <div class="gs">${d} of ${n} tasks done &middot; should be at ${exp}% today &middot; ${timePct}% of the quarter gone &middot; ${st}</div></div>
      ${rows ? `<h4 style="margin:14px 0 6px;font-size:14px">By goal</h4>${rows}` : ''}
      <p class="note" style="margin:8px 0 0">Bar = done. Yellow line = where the plan says you should be today.</p></div>`;
  };
  window.ssGoalPctHtml = p => { const h = goalRows(p, today0()); return h ? `<div class="wk"><h3>% to goal</h3><p class="note" style="margin:0 0 4px">The yellow line is where the plan says you should be today. Reviewed every week at the Lion Meeting.</p>${h}</div>` : ''; };

  // ---- one person's week
  function weekFor(p, s){
    const e = s + 6 * DAY, em = idOf(p), daily = ((em && PROG[em]) || {}).daily || {};
    const all = allTasks().filter(t => t.owner === p);
    const one = all.filter(t => !t.repeat && tDue(t) != null && tDue(t) >= s && tDue(t) <= e).sort((a, b) => tDue(a) - tDue(b) || (a.ord || 0) - (b.ord || 0));
    const repOn = window.ssRepOn || (() => false);
    const reps = all.filter(t => t.repeat && !t.done).map(t => {
      let n = 0, d = 0; for (let x = s; x <= e; x += DAY) if (repOn(t.repeat, tDue(t), x, t.until)){ n++; if ((daily[ymd(x)] || {})[t.id]) d++; }
      return {t, n, d}; }).filter(r => r.n);
    const older = all.filter(t => !t.repeat && tDue(t) != null && tDue(t) < s && !isDone(t)).sort((a, b) => tDue(a) - tDue(b));
    const nextT = all.filter(t => !t.repeat && tDue(t) != null && tDue(t) > e && tDue(t) <= e + 7 * DAY).sort((a, b) => tDue(a) - tDue(b));
    const total = one.length + reps.reduce((a, r) => a + r.n, 0), done = one.filter(isDone).length + reps.reduce((a, r) => a + r.d, 0);
    return {em, one, reps, older, nextT, total, done, pct: total ? Math.round(done / total * 100) : null};
  }
  const tone = pc => pc == null ? '' : pc >= 80 ? 'good' : pc >= 50 ? 'warn' : 'bad';
  const docId = (wk, p) => wk + '_' + (idOf(p) || p);
  const lines = t => String(t || '').split(/\n+/).map(x => x.replace(/^\s*[-*•]\s*/, '').trim()).filter(Boolean);
  const NQ = [['summary', 'How the meeting went'], ['wins', '2. Successes'], ['issues', '3. Issues'], ['opps', '4. Opportunities'], ['next', '5. Next week: top priorities'], ['adjust', 'Adjustments agreed']];

  function subscribe(){
    if (lionSub || !DB) return; lionSub = true;
    DB.collection('lion').onSnapshot(sn => { LION = {}; sn.docs.forEach(d => { LION[d.id] = d.data(); });
      const a = document.activeElement; if (!(a && a.closest && a.closest('.lion') && /INPUT|TEXTAREA/.test(a.tagName))) renderMe(); }, () => {});
  }

  // p: the person. lead: true on the Leaders page (shows the people picker).
  function lionHtml(p, lead){
    subscribe();
    const s = V.lionWk ? D(V.lionWk) : monOf(today0()), e = s + 6 * DAY, wk = ymd(s), fri = s + 4 * DAY, cur = s === monOf(today0());
    const people = POS.filter(x => x && idOf(x));
    let h = `<div class="lion"><div class="lhd"><button class="link" type="button" data-lwk="-1" aria-label="Previous week">&larr;</button><h3>Week of ${md(s)} - ${md(e)}</h3>
      <button class="link" type="button" data-lwk="1" aria-label="Next week">&rarr;</button>${cur ? '<span class="pill warn">This week</span>' : '<button class="link" type="button" data-lwk="0">Back to this week</button>'}
      <span class="note">Lion Meeting: Friday ${md(fri)}</span></div>`;
    if (lead) h += `<div class="lppl" role="group" aria-label="Person">${people.map(x => { const w = weekFor(x, s);
      return `<button type="button" data-lperson="${esc(x)}" aria-pressed="${x === p}">${esc(x)}<span class="pc">${w.pct == null ? '-' : w.pct + '%'}</span></button>`; }).join('')}</div>`;
    if (!p) return h + '<div class="empty">No one is on the team list yet.</div></div>';
    const w = weekFor(p, s), id = docId(wk, p), n = LION[id] || {}, why = n.why || {}, canEd = EDIT && !COACH, ed = canEd && editing;
    const notDone = w.one.filter(t => !isDone(t) && tDue(t) < today0()).length, openN = w.one.filter(t => !isDone(t) && tDue(t) >= today0()).length;

    // 1. Scorecard
    h += `<div class="lcard"><h3>${cur ? 'This week' : s > monOf(today0()) ? 'Coming up' : 'That week'} at a glance</h3><div class="stats">
      <div class="stat ${tone(w.pct)}"><b>${w.pct == null ? '-' : w.pct + '%'}</b><span>of this week's docket done</span></div>
      <div class="stat"><b>${w.done} / ${w.total}</b><span>items checked off</span></div>
      <div class="stat ${notDone ? 'bad' : 'good'}"><b>${notDone}</b><span>past due, not done${openN ? ` &middot; ${openN} still coming up` : ''}</span></div>
      <div class="stat ${w.older.length ? 'bad' : 'good'}"><b>${w.older.length}</b><span>overdue from earlier weeks</span></div></div></div>`;

    // % to goal
    const gr = goalRows(p, e);
    const pctH = `<div class="lcard"><h3>% to goal</h3>${gr ? gr + '<p class="note" style="margin:6px 0 0">Bar = done. Yellow line = where the plan says they should be by Sunday.</p>' : '<div class="note">No goals with tasks this week.</div>'}</div>`;

    // Docket
    const rowT = t => { const dn = isDone(t), past = tDue(t) < today0();
      const st = dn ? '<span class="st y">Done</span>' : past ? '<span class="st n">Not done</span>' : '<span class="st p">Open</span>';
      const r = why[t.id], wc = dn ? '' : ed ? `<input type="text" data-lwhy="${esc(t.id)}" value="${esc(r || '')}" placeholder="Why didn't this get done?" aria-label="Why not done: ${esc(t.text)}">`
        : r ? `<span class="why">${esc(r)}</span>` : past ? '<span class="why none">Why? Ask in the meeting</span>' : '';
      return `<tr><td>${st}</td><td>${esc(t.text)}</td><td class="due note">${md(tDue(t))}</td><td>${wc}</td></tr>`; };
    // Tasks for the week: tick them here; anything not done shows why (leaders fill that in at the Lion Meeting).
    const canTick = EDIT || p === myPerson, past = s < monOf(today0()) || cur;
    const whyL = (t, k) => { const r = why[t.id];
      return ed ? `<div class="lwhy"><input type="text" data-lwhy="${esc(t.id)}" value="${esc(r || '')}" placeholder="${k === 'rep' ? 'Why were days missed?' : "Why didn't this get done?"}" aria-label="Why not done: ${esc(t.text)}"></div>`
        : r ? `<div class="lwhy"><span class="why">Why not: ${esc(r)}</span></div>` : ''; };
    const one = t => window.taskRow(t, canTick) + (!isDone(t) && (tDue(t) < today0() || why[t.id]) ? whyL(t) : '');
    let dk = w.one.map(one).join('');
    if (w.reps.length) dk += `<h4 class="lgrp">Repeating</h4>` + w.reps.map(r => `<div class="lrep"><span class="st ${r.d === r.n ? 'y' : r.d ? 'p' : 'n'}">${r.d} of ${r.n}</span><span>${esc(r.t.text)}</span></div>${r.d < r.n && past ? whyL(r.t, 'rep') : ''}`).join('');
    if (cur && w.older.length) dk += `<h4 class="lgrp">Still open from earlier weeks</h4>` + w.older.map(one).join('');
    h += `<div class="lcard"><h3>${cur ? 'Tasks this week' : 'Tasks that week'}<span class="note" style="font-weight:400;font-size:13px">${w.one.filter(isDone).length} of ${w.one.length} done</span></h3>${dk || '<div class="note">Nothing due this week.</div>'}</div>`;

    if (window.ssHomeworkHtml) h += window.ssHomeworkHtml(p, w.one.concat(cur ? w.older : []));

    // This week's quiz: each "Learn" task with a quiz prompt, asked at the Lion Meeting.
    const qz = w.one.filter(t => t.quiz).map(t => ({t, st: isDone(t) ? '<span class="st y">Done</span>' : '<span class="st n">Not checked off</span>'}))
      .concat(w.reps.filter(r => r.t.quiz).map(r => ({t: r.t, st: `<span class="st ${r.d === r.n ? 'y' : r.d ? 'p' : 'n'}">Reviewed ${r.d} of ${r.n} days</span>`})))
      .concat(w.older.filter(t => t.quiz).map(t => ({t, st: '<span class="st n">Not checked off</span>'}))), qres = n.quiz || {};
    if (qz.length) h += `<div class="lcard"><h3>This week's quiz</h3><p class="note" style="margin:0 0 8px">What ${esc(p)} was learning this week. Ask the question at the Lion Meeting.</p>${qz.map(({t, st}) => `<div class="qz">
      <div>${st} <span class="note">${esc(t.text)}</span> ${window.ssOpenBtn ? window.ssOpenBtn(t) : ''}</div>
      <div class="qq">${esc(t.quiz)}</div>${qres[t.id] ? `<div class="qa"><b>How it went:</b> ${esc(qres[t.id])}</div>` : ''}</div>`).join('')}</div>`;

    // Meeting record
    const has = NQ.some(([k]) => lines(n[k]).length) || Object.keys(why).length || Object.keys(n.quiz || {}).length;
    if (s > monOf(today0())) return h + pctH + `</div>`;
    // Ideas: what they added to their Idea log this week, plus anything flagged for the Lion Meeting.
    const ideas = (((window.ssIdeasAll && window.ssIdeasAll()) || {})[idOf(p)] || {}).items || [], inWk = i => { const t = D(String(i.at || '').slice(0, 10)); return t >= s && t <= e; };
    const newI = ideas.filter(inWk), flagI = cur ? ideas.filter(i => i.lion && !inWk(i) && (!window.ssIdeaLive || window.ssIdeaLive(i))) : [], ownI = idOf(p) === ME_ID;
    const iRow = i => window.ssIdeaRow ? window.ssIdeaRow(i, ownI) : `<div class="prow"><div class="tx"><b>${esc(i.text)}</b></div></div>`;
    h += `<div class="lcard"><h3>Ideas${cur ? ' this week' : ' that week'}<span class="note" style="font-weight:400;font-size:13px">from ${esc(p)}'s Idea log</span></h3>`
      + (newI.length ? newI.map(iRow).join('') : `<div class="note">No new ideas added ${cur ? 'this' : 'that'} week.</div>`)
      + (flagI.length ? `<h4 class="lgrp">Flagged for the Lion Meeting</h4>` + flagI.map(iRow).join('') : '') + `</div>`;
    h += `<div class="lcard notes"><h3>Lion Meeting &middot; Friday ${md(fri)}${canEd ? `<button class="link" type="button" data-ledit style="margin-left:auto">${ed ? 'Done editing' : 'Edit'}</button>` : ''}</h3>`;
    h += n.wave ? `<div class="wave">&#127908; From the Wave recording${n.upd ? ' &middot; updated ' + md(D(n.upd.slice(0, 10))) : ''}${/^https:\/\//.test(n.wave) ? ` &middot; <a href="${esc(n.wave)}" target="_blank" rel="noopener">Open recording</a>` : ''}</div>`
      : !has && !ed ? `<div class="wave">&#127908; Record the Lion Meeting in Wave. Afterwards, ask Claude to "update ${esc(p)}'s Lion Meeting from Wave" and the notes fill in here.</div>` : '';
    h += NQ.map(([k, l]) => {
      const extra = k === 'next' && w.nextT.length ? `<div class="note">Already on next week's docket: ${w.nextT.map(t => esc(short(t.text, 60)) + ' (' + md(tDue(t)) + ')').join(' &middot; ')}</div>` : '';
      if (ed) return `<h4>${l}</h4>${extra}<textarea data-lnote="${esc(id)}" data-lk="${k}" data-lp="${esc(p)}" aria-label="${esc(l)}">${esc(n[k] || '')}</textarea>`;
      const ls = lines(n[k]);
      if (!ls.length && !has) return '';
      return `<h4>${l}</h4>${extra}${ls.length ? `<ul>${ls.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="note empty">Nothing noted.</p>'}`; }).join('');
    if (!has && !ed){ const ideas = (((window.ssIdeasAll && window.ssIdeasAll()) || {})[idOf(p)] || {}).items || [];
      const fl = ideas.filter(i => i.lion && i.status !== 'Done' && i.status !== 'Dropped');
      h += `<h4>Agenda: the 5 questions</h4><ul><li>1. Last week: what got done (above)</li><li>2. Successes: wins to acknowledge</li><li>3. Issues: what's stuck or hard</li><li>4. Opportunities: what's emerging</li><li>5. Next week: top priorities</li></ul>`;
      if (fl.length) h += `<h4>Flagged in ${esc(p)}'s Idea log for this meeting</h4><ul>${fl.map(i => `<li>${esc(i.text)}</li>`).join('')}</ul>`; }
    return h + `</div>` + pctH + `</div>`;
  }

  window.ssLionHtml = p => lionHtml(p, false);
  // My plan -> Week by week: the latest Lion Meeting's notes up top, so the review is one tap away.
  window.ssLionRecapHtml = p => {
    subscribe(); const em = idOf(p); if (!em) return '';
    const cur = ymd(monOf(today0())), tail = '_' + em;
    const hit = Object.keys(LION).filter(id => id.endsWith(tail) && id.slice(0, 10) <= cur && NQ.some(([k]) => lines(LION[id][k]).length)).sort().pop();
    if (!hit) return '';
    const n = LION[hit], s = D(hit.slice(0, 10)), why = n.why || {}, byId = {}; allTasks().forEach(t => { byId[t.id] = t; });
    const ws = Object.keys(why).filter(k => why[k] && byId[k] && !isDone(byId[k]));
    let h = `<div class="lion lrecap"><div class="lcard notes"><h3>Week in review: ${md(s)} - ${md(s + 6 * DAY)}
      <button class="link" type="button" data-mt="lion" data-lwkgo="${hit.slice(0, 10)}" style="margin-left:auto">Open the full Lion Meeting &rarr;</button></h3>`;
    h += `<div class="wave">&#127908; Lion Meeting${n.upd ? ' &middot; updated ' + md(D(n.upd.slice(0, 10))) : ''}${/^https:\/\//.test(n.wave || '') ? ` &middot; <a href="${esc(n.wave)}" target="_blank" rel="noopener">Open recording</a>` : ''}</div>`;
    h += NQ.map(([k, l]) => { const ls = lines(n[k]); return ls.length ? `<h4>${l}</h4><ul>${ls.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; }).join('');
    if (ws.length) h += `<h4>Not done yet, and why</h4><ul>${ws.map(k => `<li><b>${esc(short(byId[k].text, 90))}</b>: ${esc(why[k])}</li>`).join('')}</ul>`;
    return h + `</div></div>`;
  };
  document.addEventListener('click', e => { const g = e.target.closest('[data-lwkgo]'); if (g){ V.lionWk = g.dataset.lwkgo === ymd(monOf(today0())) ? '' : g.dataset.lwkgo; editing = false; } }, true);
  window.renderLion = function(el){
    const people = POS.filter(x => x && idOf(x));
    if (!V.lionP || !people.includes(V.lionP)) V.lionP = people.find(x => x !== myPerson) || people[0] || '';
    el.innerHTML = lionHtml(V.lionP, true);
  };

  async function save(id){
    try { await DB.collection('lion').doc(id).set(LION[id]); } catch(err){ alert('Not saved. Check your connection.'); } }
  function patch(id, p, f){ const doc = Object.assign({week: id.slice(0, 10), person: p, email: idOf(p) || ''}, LION[id] || {}); f(doc); doc.upd = new Date().toISOString(); doc.by = ME_ID; LION[id] = doc;
    clearTimeout(saveT[id]); saveT[id] = setTimeout(() => save(id), 700); }

  document.addEventListener('click', e => {
    const w = e.target.closest('[data-lwk]');
    if (w){ const k = +w.dataset.lwk, s = V.lionWk ? D(V.lionWk) : monOf(today0()); V.lionWk = k === 0 ? '' : ymd(s + k * 7 * DAY); saveV(); renderMe(); return; }
    const p = e.target.closest('[data-lperson]');
    if (p){ V.lionP = p.dataset.lperson; editing = false; saveV(); renderMe(); return; }
    if (e.target.closest('[data-ledit]')){ editing = !editing; renderMe(); }
  });
  document.addEventListener('input', e => {
    if (!EDIT) return;
    const t = e.target.closest('[data-lnote]');
    if (t) return patch(t.dataset.lnote, t.dataset.lp, d => { d[t.dataset.lk] = t.value; });
    const y = e.target.closest('[data-lwhy]');
    if (y){ const s = V.lionWk ? D(V.lionWk) : monOf(today0()), p = document.querySelector('.lion [data-lnote]').dataset.lp, id = docId(ymd(s), p);
      patch(id, p, d => { d.why = Object.assign({}, d.why || {}); if (y.value.trim()) d.why[y.dataset.lwhy] = y.value; else delete d.why[y.dataset.lwhy]; }); }
  });
})();
