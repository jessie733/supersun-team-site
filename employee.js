// Employee plan tabs: Today (daily checklist), Week by week, Quarter (goal timeline), HR files.
// Loaded after the main page script; it replaces renderPlan() and uses the page's helpers
// (DB, V, PROG, POS, EDIT, ME_ID, myPerson, QR, QL, WEEKS, allGoals, allTasks, pTasks, pGoals, taskRow, goalCard...).
(function(){
  const css = document.createElement('style');
  css.textContent = `
  .mtabs{display:flex;gap:4px;flex-wrap:wrap;border-bottom:2px solid var(--line);margin:6px 0 14px}
  .mtabs button{font:inherit;font-size:14px;border:0;background:transparent;color:var(--muted);padding:9px 14px;cursor:pointer;border-bottom:3px solid transparent;margin-bottom:-2px}
  .mtabs button[aria-selected="true"]{color:var(--navy);font-weight:700;border-bottom-color:var(--sun)}
  .dnav{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}
  .dnav h3{margin:0;min-width:15ch}
  .ck{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--line)}
  .ck:first-of-type{border-top:0}
  .ck input[type=checkbox]{width:20px;height:20px;margin-top:1px;flex:none;accent-color:var(--navy)}
  .ck .tx{flex:1;min-width:0}
  .ck.isdone .tx b{text-decoration:line-through;color:var(--muted);font-weight:500}
  .addrow{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
  .addrow input[type=text],.addrow input[type=url]{flex:1;min-width:180px}
  .qg{overflow-x:auto;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px 10px}
  .qg table{border-collapse:collapse;width:100%;min-width:720px;font-size:12.5px}
  .qg th,.qg td{padding:4px 2px;text-align:center;border-left:1px solid var(--line)}
  .qg th:first-child,.qg td:first-child{text-align:left;border-left:0;width:220px;padding-right:8px}
  .qg th{color:var(--muted);font-weight:500;font-size:11.5px}
  .qg .now{background:color-mix(in srgb,var(--sun) 16%,transparent)}
  .qg .bar{height:14px;border-radius:4px}
  .qg .cnt{display:inline-block;min-width:18px;border-radius:9px;background:var(--navy);color:var(--panel);font-size:11px;padding:1px 5px}
  .qg .cnt.ok{background:var(--good)}
  .wkd>summary{cursor:pointer;list-style:none;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
  .wkd>summary::-webkit-details-marker{display:none}
  .wkd>summary h3{margin:0}
  .wkd[open]>summary{margin-bottom:6px}
  .wkchips{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0}
  .hrsec{margin-top:14px}
  .hrrow{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line);flex-wrap:wrap}
  .hrrow:first-of-type{border-top:0}
  .hrrow .tx{flex:1;min-width:200px}
  .hrrow a.open{font-weight:600}
  @media (max-width:480px){.mtabs button{padding:8px 8px;font-size:13.5px}}
  .newfor{border:2px solid var(--sun);border-radius:10px;padding:10px 12px;background:color-mix(in srgb,var(--sun) 10%,var(--panel))}
  .tkform{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-top:8px}
  .tkform label{display:flex;flex-direction:column;gap:3px;font-size:13px;color:var(--muted)}
  .tkform .wide{grid-column:1/-1}
  .tkform [hidden]{display:none}
  .ibtns{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px}
  .ibtns button.ghost[aria-pressed="true"]{border-color:var(--sun);font-weight:600}
  .idea .tx>b{display:inline}
  .tkok{font-weight:700;color:var(--good)}
  .tkok:not(:empty){background:#e8f6ec;border:1px solid #9fd5ae;border-radius:8px;padding:10px 12px;margin-top:8px}
  #tkGo[disabled]{opacity:.6;cursor:default}
  .flash{animation:ssfl 2.5s ease-out;border-radius:8px}
  .nfrow{border-left:3px solid var(--sun);padding-left:8px;margin:6px 0;border-radius:4px}
  .nfgot{display:flex;gap:8px;align-items:center;margin:2px 0 6px}
  .nfgot .pill{color:var(--sun);border-color:var(--sun)}
  @keyframes ssfl{from{background:rgba(255,196,0,.35)}to{background:transparent}}
  #ntBar{position:fixed;right:14px;bottom:14px;z-index:50;border:0;border-radius:22px;padding:10px 16px;font:inherit;font-weight:700;background:var(--navy);color:var(--panel);box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer}
  #ntToast{position:fixed;left:50%;transform:translateX(-50%);top:14px;z-index:51;max-width:92vw;border-radius:10px;padding:10px 14px;background:var(--navy);color:var(--panel);box-shadow:0 4px 14px rgba(0,0,0,.25)}
  `;
  document.head.appendChild(css);

  let TEAM = [], tkDraft = {to:'', text:'', due:'', note:'', rep:'', rem:''}, tkMsg = '', tkBad = false, justAdded = '', knownTasks = null, tkBusy = false, tkLast = null;
  let HR = [], DAILY = {}, hrDraft = {title:'', url:'', kind:'How we work', for:'all'}, dlDraft = {text:'', days:'wk', when:'day', for:'me'}, myDraft = '';
  const WHENS = [['start','Start of day'],['day','During the day'],['end','End of day']];
  const KINDS = ['How we work', 'My position', 'Pay & benefits', 'Policies & safety', 'Training', 'Other'];
  const DAYSETS = {wk:[1,2,3,4,5], all:[0,1,2,3,4,5,6], mon:[1], tue:[2], wed:[3], thu:[4], fri:[5], sat:[6], sun:[0]};
  const DAYLBL = {wk:'Weekdays', all:'Every day', mon:'Mondays', tue:'Tuesdays', wed:'Wednesdays', thu:'Thursdays', fri:'Fridays', sat:'Saturdays', sun:'Sundays'};
  const daysLabel = d => { const k = Object.keys(DAYSETS).find(k => String(DAYSETS[k])===String(d||[])); return k ? DAYLBL[k] : 'Some days'; };
  const safeUrl = u => /^https:\/\//i.test(String(u||'')) ? u : '';
  const emailOf = (p, locked) => (locked || p===myPerson) ? ME_ID : idOf(p);
  const mt = () => V.mt || 'today';
  const dayT = () => V.day ? D(V.day) : today0();
  const prog = em => (em && PROG[em]) || {};
  // The handbook and How We Work Together (collection "policy"), and Jessie's countersignatures (collection "signoffs").
  let POL = {}, SIGNOFF = {}, IDEAS = {};

  (async () => {
    const db = await claude.use('db'); if (!db) return;
    db.collection('hrdocs').onSnapshot(s => { HR = s.docs.map(d => ({id:d.id, ...d.data()})); rerender(); }, () => {});
    db.collection('policy').onSnapshot(s => { POL = {}; s.docs.forEach(d => { POL[d.id] = d.data(); }); rerender(); }, () => {});
    // The onboarding start date (follows the cash plan), shown as the start date in a position agreement.
    db.doc('settings/onboard_bd').onSnapshot(d => { if (d.exists && d.data().start){ window.ssOnbStart = d.data().start; } }, () => {});
    db.collection('signoffs').onSnapshot(s => { SIGNOFF = {}; s.docs.forEach(d => { SIGNOFF[d.id] = d.data(); }); rerender(); }, () => {});
    db.collection('ideas').onSnapshot(s => { IDEAS = {}; s.docs.forEach(d => { IDEAS[d.id] = d.data(); }); if (V.view==='all') renderAll(); else if (!typing()) rerender(); }, () => {});
    db.collection('daily').onSnapshot(s => { DAILY = {}; s.docs.forEach(d => { DAILY[d.id] = d.data(); }); rerender(); }, () => {});
    db.collection('goals').onSnapshot(() => { setTimeout(() => { if (EDIT && V.view==='all') renderAll(); }, 50); }, () => {});
    db.collection('tasks').onSnapshot(s => { const list = s.docs.map(d => ({id:d.id, ...d.data()})); setTimeout(() => { checkNew(list); if (!typing()) rerender(); }, 60); }, () => {});
    try { const r = await SS.client.rpc('team_people'); TEAM = (r && r.data) || []; } catch(e){}
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
    rerender();
  })();
  function rerender(){ if (V.view==='me' || (!EDIT && !V.view)) renderMe(); }

  function typing(){ const a = document.activeElement; return a && $('meView').contains(a) && a.matches('input[type=text],input[type=url],input[type=date],select,textarea'); }

  // ---------------------------------------------------------------- the tabbed plan
  window.renderPlan = renderPlan = function(p, locked){
    if (typing()) return;
    if (V.mt === 'lion') V.mt = 'week';   // the Lion Meeting now lives in Week by week
    const tab = mt(), em = emailOf(p, locked);
    const tabs = [['today','Today'],['week','Week by week'],['quarter','Quarter'],['hr','Position & files']];
    // The idea log: the person's own, or any person's for a leader. Never for the coach.
    if (!COACH && (em === ME_ID || EDIT)) tabs.splice(4, 0, ['ideas', 'Idea log']);
    let h = `<div class="planhd"><h2>${esc(p)}${locked ? '' : "'s plan"}</h2></div>
      <div class="mtabs" role="tablist" aria-label="Plan views">${tabs.map(([k,l]) => `<button type="button" role="tab" data-mt="${k}" aria-selected="${tab===k}">${l}</button>`).join('')}</div>`;
    if (tab==='today') h += todayHtml(p, locked, em);
    else if (tab==='week') h += window.ssLionHtml ? window.ssLionHtml(p) : weekHtml(p, locked);
    else if (tab==='quarter') h += quarterHtml(p, locked) + (!COACH && (em === ME_ID || EDIT) ? planIdeasHtml(em) : '');
    else if (tab==='ideas' && !COACH && (em === ME_ID || EDIT)) h += ideasHtml(p, locked, em);
    else if (tab==='hr') h += hrHtml(p, locked, em);
    else h += todayHtml(p, locked, em);
    $('meView').innerHTML = h;
  };

  // ---------------------------------------------------------------- repeating tasks
  // A task can repeat from its first date: weekdays, weekly or every 2 weeks on that weekday, or monthly on that date.
  // Each day it shows up is checked off on its own (the day's checklist ticks), so last Friday's tick doesn't carry over.
  const REPS = [['','Does not repeat'],['weekdays','Every weekday'],['weekly','Every week'],['biweekly','Every 2 weeks'],['monthly','Every month']];
  const DOW = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  function repOn(rep, start, t, until){
    if (!rep || start==null || t < start || (until && t > D(until))) return false;
    const d = new Date(t), s0 = new Date(start), wd = d.getUTCDay();
    if (rep==='weekdays') return wd>=1 && wd<=5;
    if (rep==='weekly') return wd===s0.getUTCDay();
    if (rep==='biweekly') return Math.round((t-start)/DAY) % 14 === 0;
    if (rep==='monthly'){ const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth()+1, 0)).getUTCDate(); return d.getUTCDate()===Math.min(s0.getUTCDate(), last); }
    return false; }
  function repLabel(rep, start){
    const s0 = start==null ? null : new Date(start), dn = s0 ? DOW[s0.getUTCDay()] : '';
    const nth = n => n + (n%10===1&&n!==11?'st':n%10===2&&n!==12?'nd':n%10===3&&n!==13?'rd':'th');
    return {weekdays:'Repeats every weekday', weekly:`Repeats every ${dn}`, biweekly:`Repeats every other ${dn}`, monthly: s0 ? `Repeats monthly on the ${nth(s0.getUTCDate())}` : 'Repeats monthly'}[rep] || ''; }

  // ---------------------------------------------------------------- Today
  function todayHtml(p, locked, em){
    const t = dayT(), key = ymd(t), wd = new Date(t).getUTCDay(), isToday = t===today0();
    const own = !!em && em===ME_ID, canTick = own;
    const ticks = (prog(em).daily || {})[key] || {};
    const onDay = i => (i.days || DAYSETS.wk).includes(wd);
    const teamItems = ((DAILY.everyone || {}).items || []).filter(onDay).filter(i => !(i.skip || []).includes(em)).map(i => ({...i, team: true}));  // skip: emails an everyone item leaves out
    const items = teamItems.concat(((em && DAILY[em]) || {}).items || []).filter(onDay);
    const mine = (prog(em).mine || []).filter(i => i.rep ? repOn(i.rep, D(i.date), t, i.until) : i.date===key);
    // This week's plan tasks (Mon-Sun around the day shown), plus anything still open from before.
    const ws = t - ((wd + 6) % 7) * 86400000, we = ws + 6 * 86400000;
    // Today stays about today: a task due on an earlier day drops off once it's done (unless it was checked off on this day).
    // Week by week still lists every task, done or not.
    const doneOn = x => x.doneOn || ((prog(em).doneOn || {})[x._c + '/' + x.id]) || '';
    const keep = x => !(isDone(x) && tDue(x) < t && doneOn(x) !== key);
    const dueAll = allTasks().filter(x => x.owner===p && !x.repeat && tDue(x)!=null && ((tDue(x) >= ws && tDue(x) <= we) || (isToday && tDue(x) < ws && !isDone(x))) ).filter(keep).sort((a,b) => tDue(a)-tDue(b));
    // Tasks a teammate assigned sit on the checklist between Start of day and End of day, marked New until "Got it" is tapped.
    const fromMate = x => x.by && x.by!==em;
    const noDue = isToday ? allTasks().filter(x => x.owner===p && !x.repeat && tDue(x)==null && fromMate(x) && !isDone(x)) : [];
    const given = dueAll.filter(fromMate).concat(noDue), onbT = dueAll.filter(x => x.onbDay && !fromMate(x) && (tDue(x)===t || (isToday && tDue(x) < t && !isDone(x)))).sort((a, b) => tDue(a) - tDue(b) || (a.ord || 0) - (b.ord || 0)), due = dueAll.filter(x => !fromMate(x) && !x.onbDay);
    const repT = allTasks().filter(x => x.owner===p && x.repeat && !x.done && repOn(x.repeat, tDue(x), t, x.until) && (!x.by || x.by===em || fromMate(x)));
    const all = items.length + mine.length + given.length + repT.length + onbT.length + due.length, done = items.filter(i => ticks[i.id]).length + mine.filter(i => ticks[i.id]).length + given.filter(x => isDone(x)).length + repT.filter(x => ticks[x.id]).length + onbT.filter(x => isDone(x)).length + due.filter(x => isDone(x)).length;
    const label = new Date(t).toLocaleDateString('en-US',{weekday:'long', month:'long', day:'numeric', timeZone:'UTC'});
    let h = `<div class="dnav"><button class="link" type="button" data-day="-1" aria-label="Previous day">&larr;</button><h3>${isToday ? 'Today, ' : ''}${esc(label)}</h3><button class="link" type="button" data-day="1" aria-label="Next day">&rarr;</button>
      ${isToday ? '' : '<button class="link" type="button" data-day="0">Back to today</button>'}
      ${all ? `<span class="sumbar"><span class="meter"><i style="width:${Math.round(done/all*100)}%"></i></span>${done} of ${all} done</span>` : ''}</div>`;
    h += `<div class="wk"><h3>Daily checklist</h3>`;
    if (!items.length && !mine.length && !given.length && !repT.length && !onbT.length && !due.length) h += `<div class="note">${EDIT ? 'No checklist items for this day yet. Add them below.' : 'Nothing on your checklist for this day.'}</div>`;
    // Start of day and End of day are each one line on the checklist that opens into its own checklist:
    // Start: everyone's steps (Clock in) first, then the person's own. End: the person's own, then win + lesson and Clock out.
    const ckOne = i => ckRow(i.id, i.text, (i.team ? (i.skip && i.skip.length ? 'Crew · ' : 'Everyone · ') : '') + daysLabel(i.days), !!ticks[i.id], canTick,
        EDIT ? `<button class="link" type="button" data-dldel="${esc(i.id)}" data-dlteam="${i.team?1:''}">${i.team ? 'Remove for everyone' : 'Remove'}</button>` : '');
    const gRow = x => { const r = taskRow(x, EDIT || own); if (!(own && !seen()[x.id] && !isDone(x))) return r;
      return `<div class="nfrow">${r}<div class="nfgot"><span class="pill">New</span><button class="act" type="button" data-tkseen="${esc(x.id)}">Got it</button></div></div>`; };
    const sec = t => `<div class="note" style="margin:8px 0 0;font-weight:700;color:var(--ink)">${t}</div>`;
    const assignedHtml = () => (given.length || repT.length ? `<div id="${own ? 'newFor' : 'givenSec'}">` + sec(own ? 'Assigned to me' : 'Assigned to ' + esc(p)) + given.map(gRow).join('')
      + repT.map(x => ckRow(x.id, x.text, [fromName(x) && x.by!==em ? 'From ' + fromName(x) : '', repLabel(x.repeat, tDue(x)) + (x.until ? ' until ' + md(D(x.until)) : ''), x.note || ''].filter(Boolean).join(' \u00b7 '), !!ticks[x.id], canTick, window.ssOpenBtn ? window.ssOpenBtn(x) : '')).join('') + '</div>' : '')
      // One-day onboarding items (onboard.js) sit on the checklist for their day, and stay until they're done.
      + (due.length ? sec((own ? 'My' : esc(p) + "'s") + ' tasks this week') + due.map(x => taskRow(x, EDIT || own)).join('') : '')
      + (onbT.length ? sec(p === 'New Business Development Rep' ? 'Your first 90 days' : 'New Business Development onboarding') + onbT.map(x => taskRow(x, EDIT || own)).join('') : '');
    const mineHtml = () => mine.length ? sec(own ? 'Added by me' : 'Added by ' + esc(p)) + mine.map(i => { const r = ckRow(i.id, i.text, [i.rep ? repLabel(i.rep, D(i.date)) : '', i.remind ? '\u{1F514} ' + remLabel(i.remind) : ''].filter(Boolean).join(' \u00b7 '), !!ticks[i.id], canTick, own ? `<button class="link" type="button" data-mydel="${esc(i.id)}">Remove</button>` : '');
      return i.id===justAdded ? `<div class="flash">${r}</div>` : r; }).join('') : '';
    // Order of the day: Start of day, what others assigned, during the day, what I added, End of day.
    let midDone = false; const mid = () => { if (midDone) return ''; midDone = true; return assignedHtml(); };
    let mineDone = false; const mineOnce = () => { if (mineDone) return ''; mineDone = true; return mineHtml(); };
    WHENS.forEach(([w, wl]) => { if (w==='day') h += mid(); if (w==='end'){ h += mid(); h += mineOnce(); }
      let its = items.filter(i => (i.when || 'day')===w); if (!its.length) return;
      if (w==='day'){ h += `<div class="note" style="margin:8px 0 0;font-weight:700;color:var(--ink)">${wl}</div>` + its.map(ckOne).join(''); return; }
      its = w==='start' ? its.filter(i => i.team).concat(its.filter(i => !i.team)) : its.filter(i => !i.team).concat(its.filter(i => i.team));
      const n = its.filter(i => ticks[i.id]).length, all = n===its.length, k = key + w;
      h += `<details class="ckgrp${all ? ' isdone' : ''}" data-ckgrp="${k}"${openCk.has(k) ? ' open' : ''}><summary>
        <span class="ckbox" aria-hidden="true">${all ? '&#10003;' : ''}</span><span class="tx"><b>${own ? 'Review my ' : ''}${wl.toLowerCase().replace(/^./, c => own ? c : c.toUpperCase())} checklist</b>
        <span class="note">${n} of ${its.length} done</span></span><span class="chev" aria-hidden="true">&#9662;</span></summary>
        <div class="ckin">${its.map(ckOne).join('')}</div></details>`; });
    h += mid() + mineOnce();
    if (EDIT) h += `<div class="addrow"><input type="text" id="dlText" value="${esc(dlDraft.text)}" placeholder="Add a checklist item, e.g. Check van stock before leaving" aria-label="New daily checklist item">
        <select id="dlWhen" aria-label="When in the day">${WHENS.map(([k,l]) => `<option value="${k}"${k===dlDraft.when?' selected':''}>${l}</option>`).join('')}</select>
        <select id="dlDays" aria-label="Which days">${Object.keys(DAYLBL).map(k => `<option value="${k}"${k===dlDraft.days?' selected':''}>${DAYLBL[k]}</option>`).join('')}</select>
        <select id="dlFor" aria-label="Whose checklist">${em ? `<option value="me"${dlDraft.for==='me'?' selected':''}>Just ${esc(p)}</option>` : ''}<option value="everyone"${dlDraft.for==='everyone'||!em?' selected':''}>Everyone</option></select>
        <button class="act" type="button" id="dlAdd">Add</button></div>`;
    h += `</div>`;
    if (!em){ h += `<p class="note">${esc(p)} isn't on the team list yet, so only the everyone items show.</p>`; return h; }
    if (own) h += addTaskHtml(key);
    if (own) h = (window.ssReportsHtml ? window.ssReportsHtml() : '') + waitingHtml() + newForHtml() + h + sentHtml();
    return h;
  }

  // ---------------------------------------------------------------- tasks anyone can add, and "new for you" alerts
  const nameOf = em => (TEAM.find(x => x.email===em) || {}).person || '';
  const emailFor = person => (TEAM.find(x => x.person===person) || {}).email || '';
  const fromName = t => nameOf(t.by) || t.byName || '';
  const seen = () => prog(ME_ID).seen || {};
  const newForMe = list => (list || TASKS).filter(t => myPerson && t.owner===myPerson && t.by && t.by!==ME_ID && !t.done && !isDone({...t, _c:'tasks'}) && !seen()[t.id]);
  function newForHtml(){
    const ts = newForMe().sort((a,b) => String(a.due).localeCompare(String(b.due)));
    const canAsk = 'Notification' in window && Notification.permission==='default';
    // New tasks now sit on the checklist itself (marked New, with Got it), so this only offers alerts.
    if (true || !ts.length) return canAsk ? `<p class="note"><button class="link" type="button" id="ntAsk">Turn on alerts on this device</button> to get a pop-up when someone gives you a task.</p>` : '';
    return `<div class="wk newfor" id="newFor"><h3>New for you</h3>${ts.map(t => `<div class="prow"><div class="tx"><b>${esc(t.text)}</b>
        <div class="note">From ${esc(fromName(t) || 'a teammate')}${t.due ? ' &middot; due ' + md(D(t.due)) : ''}</div>${t.note ? `<div class="note">${esc(t.note)}</div>` : ''}</div>
        <button class="act" type="button" data-tkseen="${esc(t.id)}">Got it</button></div>`).join('')}
      ${canAsk ? `<p class="note" style="margin:8px 0 0"><button class="link" type="button" id="ntAsk">Turn on alerts on this device</button> to get a pop-up next time.</p>` : ''}</div>`;
  }
  // Times a task can ping its owner's phone on the day it's due (Central time). The push function sends them.
  const REMS = [['07:30','7:30 AM'],['08:00','8:00 AM'],['09:00','9:00 AM'],['10:00','10:00 AM'],['11:00','11:00 AM'],['12:00','12:00 PM'],['13:00','1:00 PM'],['14:00','2:00 PM'],['15:00','3:00 PM'],['16:00','4:00 PM'],['17:00','5:00 PM'],['18:00','6:00 PM'],['19:00','7:00 PM']];
  const remLabel = v => (REMS.find(r => r[0] === v) || [, v])[1];
  window.ssRemLabel = remLabel;
  function addTaskHtml(dayKey){
    const others = TEAM.filter(x => x.email!==ME_ID), forMe = !tkDraft.to;
    return `<div class="wk" id="addBox"><h3>Add a task</h3>
      <div class="tkform">
        <label class="wide">Task<input type="text" id="tkText" value="${esc(tkDraft.text)}" placeholder="What needs to get done?"></label>
        <label>Assign to<select id="tkTo"><option value="">Me</option>${others.map(x => `<option value="${esc(x.person)}"${x.person===tkDraft.to?' selected':''}>${esc(x.person)}</option>`).join('')}</select></label>
        <label><span id="tkDueLab">${tkDraft.rep ? 'First day' : 'Due'}</span><input type="date" id="tkDue" value="${esc(tkDraft.due || dayKey)}"></label>
        <label>Repeats<select id="tkRep">${REPS.map(([k,l]) => `<option value="${k}"${k===tkDraft.rep?' selected':''}>${l}</option>`).join('')}</select></label>
        <label>Send a notification at<select id="tkRem"><option value="">No notification</option>${REMS.map(([v,l]) => `<option value="${v}"${v===tkDraft.rem?' selected':''}>${l}</option>`).join('')}</select></label>
        <label class="wide" id="tkNoteWrap"${forMe ? ' hidden' : ''}>Details for them (optional)<input type="text" id="tkNote" value="${esc(tkDraft.note)}" placeholder="Phone number, address, what done looks like"></label>
      </div><div class="btns" style="margin-top:8px"><button class="act" type="button" id="tkGo"${tkBusy ? ' disabled' : ''}>${tkBusy ? 'Adding\u2026' : 'Add'}</button></div>
      <p class="status${tkBad ? '' : ' tkok'}" id="tkSt" role="status">${esc(tkMsg)}</p></div>`;
  }
  let sentWk = null;
  const monOf = t => t - ((new Date(t).getUTCDay()+6)%7)*DAY;
  function sentHtml(){
    const all = TASKS.filter(t => t.by===ME_ID && t.owner!==myPerson);
    if (!all.length) return '';
    const s = sentWk ?? monOf(dayT()), e = s + 6*DAY, cur = s===monOf(today0()), dn = t => !!t.done || isDone({...t, _c:'tasks'});
    const inWk = all.filter(t => !t.repeat && t.due && D(t.due) >= s && D(t.due) <= e).sort((a,b) => D(a.due)-D(b.due));
    const older = cur ? all.filter(t => !t.repeat && t.due && D(t.due) < s && !dn(t)).sort((a,b) => D(a.due)-D(b.due)) : [];
    const reps = all.filter(t => t.repeat && D(t.due) <= e && (!t.until || D(t.until) >= s));
    const byD = {}; inWk.forEach(t => (byD[t.due] = byD[t.due] || []).push(t));
    const grp = (lab, ts) => `<div class="note" style="margin:10px 0 0;font-weight:700;color:var(--ink)">${lab}</div>` + row(ts);
    const done = inWk.filter(dn).length;
    let h = `<div class="wk" id="sentBox"><h3>Tasks I've assigned</h3>
      <div class="dnav" style="margin:4px 0 0"><button class="link" type="button" data-sentwk="-1" aria-label="Previous week">&larr;</button><b>Week of ${md(s)} - ${md(e)}</b><button class="link" type="button" data-sentwk="1" aria-label="Next week">&rarr;</button>
      ${cur ? '' : '<button class="link" type="button" data-sentwk="0">This week</button>'}${inWk.length ? `<span class="sumbar"><span class="meter"><i style="width:${Math.round(done/inWk.length*100)}%"></i></span>${done} of ${inWk.length} done</span>` : ''}</div>`;
    if (older.length) h += grp('Still open from earlier weeks', older);
    h += Object.keys(byD).sort().map(k => grp(new Date(D(k)).toLocaleDateString('en-US',{weekday:'long', month:'short', day:'numeric', timeZone:'UTC'}), byD[k])).join('');
    if (reps.length) h += grp('Repeating', reps);
    if (!older.length && !inWk.length && !reps.length) h += `<div class="note" style="margin-top:8px">Nothing you assigned is due this week.</div>`;
    return h + `</div>`;
  }
  function row(ts){
    return ts.map(t => { const dn = !!t.done || isDone({...t, _c:'tasks'});
      return `<div class="prow${dn?' isdone':''}${t.id===justAdded?' flash':''}"><span aria-hidden="true">${dn?'&#10003;':'&#9675;'}</span><div class="tx"><b>${esc(t.text)}</b>
        <div class="note">For ${esc(t.owner)}${t.repeat ? ' &middot; ' + esc(repLabel(t.repeat, D(t.due))) + ' from ' + md(D(t.due)) : (t.due ? ' &middot; due ' + md(D(t.due)) : '') + ' &middot; ' + (dn ? 'Done' : 'Open')}</div></div>
        <button class="link" type="button" data-tkdel="${esc(t.id)}">Remove</button></div>`; }).join('');
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-sentwk]'); if (!b) return;
    const k = +b.dataset.sentwk; sentWk = k===0 ? null : (sentWk ?? monOf(dayT())) + k*7*DAY; rerender(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-day]')) sentWk = null; }, true);
  const baseTaskRow = taskRow;
  window.taskRow = taskRow = function(t, canTick){
    let h = baseTaskRow(t, canTick); const n = t.by ? fromName(t) : '';
    if (n && t.by!==ME_ID) h = h.replace('</b>', `</b><div class="note">From ${esc(n)}</div>`);
    if (t.repeat) h = h.replace('</b>', `</b><div class="note">${esc(repLabel(t.repeat, tDue(t)) + (t.until ? ' until ' + md(D(t.until)) : ''))} (check it off on Today)</div>`);
    if (t.remind) h = h.replace('</b>', `</b><div class="note">\u{1F514} Notification at ${esc(remLabel(t.remind))}</div>`);
    if ((t.open || (t.links || []).length) && window.ssOpenBtn) h = h.replace('</b>', `</b><div style="margin-top:4px">${window.ssOpenBtn(t)}</div>`);
    return h; };
  function updateBadge(){
    const n = newForMe().length;
    let bar = $('ntBar');
    if (!n){ if (bar) bar.remove(); } else {
      if (!bar){ bar = document.createElement('button'); bar.id = 'ntBar'; bar.type = 'button'; document.body.appendChild(bar); }
      bar.textContent = `\u{1F514} ${n} new task${n===1?'':'s'} for you`; }
    window.ssBadges = {...(window.ssBadges || {}), tasks: n}; document.dispatchEvent(new Event('ss:badges'));
  }
  function toast(msg){ let t = $('ntToast'); if (!t){ t = document.createElement('div'); t.id = 'ntToast'; t.setAttribute('role','status'); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(toast.tm); toast.tm = setTimeout(() => { t.hidden = true; }, 7000); }
  async function sysNotify(t){
    if (window.ssPushOn || !('Notification' in window) || Notification.permission!=='granted') return;   // with push on, the server sends it
    const title = 'New task from ' + (fromName(t) || 'a teammate'), body = t.text + (t.due ? ' (due ' + md(D(t.due)) + ')' : '');
    try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) { await reg.showNotification(title, {body, icon: 'icon-192.png', tag: 'task-' + t.id}); return; } } catch(e){}
    try { new Notification(title, {body, icon: 'icon-192.png'}); } catch(e){}
  }
  function checkNew(list){
    if (knownTasks===null){ knownTasks = new Set(list.map(t => t.id)); updateBadge(); return; }
    const fresh = newForMe(list).filter(t => !knownTasks.has(t.id));
    list.forEach(t => knownTasks.add(t.id));
    fresh.forEach(t => { toast(`New task from ${fromName(t) || 'a teammate'}: ${t.text}`); sysNotify(t); });
    updateBadge();
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('#ntBar,#ntAsk,#tkGo,[data-tkseen],[data-tkdel]'); if (!b) return;
    if (b.id==='ntBar'){ V.view = 'me'; V.me = myPerson; V.mt = 'today'; V.day = ''; saveV(); renderMe(); const nf = $('newFor'); if (nf) nf.scrollIntoView({block:'start'}); return; }
    if (b.id==='ntAsk'){ try { await Notification.requestPermission(); } catch(e){} if (window.ssPushSave) window.ssPushSave(true); renderMe(); return; }
    if (b.dataset.tkseen){ const s = {...seen(), [b.dataset.tkseen]: 1}; Object.keys(s).forEach(k => { if (!TASKS.some(t => t.id===k)) delete s[k]; });
      try { await saveProg({seen: s}); } catch(err){} updateBadge(); renderMe(); return; }
    if (b.dataset.tkdel){ if (b.dataset.sure!=='1'){ b.dataset.sure = '1'; b.textContent = 'Remove? Click again'; return; }
      try { await DB.collection('tasks').doc(b.dataset.tkdel).delete(); } catch(err){ tkMsg = 'Remove did not go through.'; } renderMe(); return; }
    if (b.id==='tkGo'){ if (tkBusy) return;
      const to = $('tkTo').value, text = $('tkText').value.trim(), due = $('tkDue').value || ymd(dayT()), note = $('tkNote').value.trim(), rep = $('tkRep').value, rem = $('tkRem').value;
      // Same task for the same person in the last 2 minutes: ask before adding it again.
      const sig = to + '|' + text.toLowerCase() + '|' + due + '|' + rep + '|' + rem;
      if (text && tkLast && tkLast.sig===sig && Date.now() - tkLast.at < 120000 && b.dataset.sure!=='1'){
        b.dataset.sure = '1'; b.textContent = 'Already added \u2014 add again?';
        $('tkSt').textContent = `You just added this${to ? ' for ' + to : ''}. Click again only if you want a second copy.`; $('tkSt').className = 'status'; return; }
      tkBad = true; if (!text){ tkMsg = 'Type the task first.'; $('tkSt').textContent = tkMsg; $('tkSt').className = 'status'; $('tkText').focus(); return; }
      const when = due===ymd(today0()) ? 'today' : md(D(due));
      tkBusy = true; b.disabled = true; b.textContent = 'Adding\u2026'; $('tkSt').textContent = ''; $('tkSt').className = 'status';
      if (!to){ const id = 'm' + Date.now().toString(36);
        try { await saveProg({mine: (prog(ME_ID).mine || []).concat(Object.assign(rep ? {id, text, date: due, rep} : {id, text, date: due}, rem ? {remind: rem} : {}))}); tkBad = false; justAdded = id;
          tkMsg = rep ? `\u2713 Added to your checklist. ${repLabel(rep, D(due))}, starting ${when}.` : due===ymd(dayT()) ? `✓ Added to your checklist${when==='today' ? ' for today' : ''}.` : `✓ Added to your checklist for ${when}.`; }
        catch(err){ tkMsg = 'That did not save. Try again.'; }
      } else {
        const d = D(due), wk = WEEKS.find(([s,e2]) => d >= s && d <= e2);
        const doc = {goal:'', text, owner: to, toEmail: emailFor(to), due, week: wk ? ymd(wk[0]) : due, note, done: false,
                     assigned: ymd(Date.now()), created: new Date().toISOString(), by: ME_ID, byName: myPerson};
        if (rep) doc.repeat = rep;
        if (rem) doc.remind = rem;
        try { const r = await DB.collection('tasks').add(doc); tkBad = false; justAdded = (r && r.id) || '';
          tkMsg = rep ? `✓ Sent to ${to}: \u201c${text}\u201d. ${repLabel(rep, D(due))}, starting ${when}.` : `✓ Sent to ${to}: \u201c${text}\u201d, due ${when}. It's on their Today list now.`; }
        catch(err){ tkMsg = 'That did not save. Try again.'; }
      }
      tkBusy = false;
      if (!tkBad && rem) tkMsg += ` \u{1F514} ${to ? to + ' gets' : "You'll get"} a notification at ${remLabel(rem)}${rep ? ' each day it comes up' : ''}.`;
      if (!tkBad){ tkLast = {sig, at: Date.now()}; tkDraft = {to:'', text:'', due:'', note:'', rep:'', rem:''}; document.activeElement.blur();
        clearTimeout(tkTimer); tkTimer = setTimeout(() => { tkMsg = ''; justAdded = ''; const st = $('tkSt'); if (st) st.textContent = ''; }, 8000); }
      renderMe(); return; }
  });
  let tkTimer = 0;
  document.addEventListener('input', e => { const m = {tkText:'text', tkDue:'due', tkNote:'note'}[e.target.id]; if (m) tkDraft[m] = e.target.value; });
  document.addEventListener('change', async e => { const t = e.target;
    if (t.id==='tkRem'){ tkDraft.rem = t.value; return; }
    if (t.id==='tkRep'){ tkDraft.rep = t.value; const l = $('tkDueLab'); if (l) l.textContent = t.value ? 'First day' : 'Due'; return; }
    if (t.id==='tkTo'){ tkDraft.to = t.value; const w = $('tkNoteWrap'); if (w) w.hidden = !t.value; }
    // ticking a task someone gave you (or one you gave) also marks the task itself done, so the other person sees it
    if (t.dataset && t.dataset.pdone && t.dataset.pdone.startsWith('tasks/')){ const id = t.dataset.pdone.slice(6), task = TASKS.find(x => x.id===id);
      if (task && (EDIT || task.by===ME_ID || task.toEmail===ME_ID)) { try { await DB.collection('tasks').doc(id).update(t.checked ? {done: true, doneOn: ymd(today0())} : {done: false}); } catch(err){} } }
  });
  const openCk = new Set();
  document.addEventListener('click', e => { const sm = e.target.closest('details[data-ckgrp] > summary'); if (!sm) return; const d = sm.parentElement, k = d.dataset.ckgrp; d.open ? openCk.delete(k) : openCk.add(k); });
  function ckRow(id, text, sub, on, canTick, extra){
    return `<div class="ck${on?' isdone':''}">${canTick ? `<input type="checkbox" data-dtick="${esc(id)}" ${on?'checked':''} aria-label="Done: ${esc(text)}">` : `<span aria-hidden="true">${on?'&#10003;':'&#9675;'}</span>`}
      <div class="tx"><b>${esc(text)}</b>${sub?`<div class="note">${esc(sub)}</div>`:''}</div>${extra||''}</div>`;
  }

  // ---------------------------------------------------------------- Week by week
  // Plans start Monday Dec 7 2026, so Q1 runs Dec 7 - Mar 31 and its weeks are full Mon-Sun weeks.
  QR[0][0] = D('2026-12-07'); QL[0] = 'Q1 (Dec-Mar)';
  const PWEEKS = (() => { const w = []; for (let s = D('2026-12-07'); s <= D('2027-12-31'); s += 7*DAY) w.push([s, s + 6*DAY]); return w; })();
  function qWeeks(q){ const [a,b] = QR[q-1], k1 = D('2027-01-04');
    return PWEEKS.map(w => ({s:w[0], e:w[1], n: Math.round((w[0]-k1)/(7*DAY)) + 1})).filter(w => w.e >= a && w.s <= b); }
  function weekHtml(p, locked){
    const q = planQ(), ts = pTasks(p, q), wks = qWeeks(q), t0 = today0(), [qa] = QR[q-1], canTick = EDIT || (locked && p===myPerson);
    let h = `<div class="planhd" style="margin-top:0">${qSeg(q)}${sumBar(ts)}</div>` + (window.ssGoalPctHtml ? window.ssGoalPctHtml(p) : '');
    const curIdx = wks.findIndex(w => t0 >= w.s && t0 <= w.e), cw = curIdx >= 0 ? wks[curIdx] : null;
    // Unfinished tasks from past weeks roll into this week so they stay in sight.
    const rolled = cw ? ts.filter(x => !x.repeat && tDue(x) < cw.s && !isDone(x)) : [];
    const late = cw ? [] : ts.filter(x => tDue(x) < qa);
    if (late.length) h += `<div class="wk"><h3>Still open from earlier</h3>${late.map(x => taskRow(x, canTick)).join('')}</div>`;
    h += wks.map((w, i) => {
      const moved = i < curIdx ? ts.filter(x => tDue(x) >= w.s && tDue(x) <= w.e && rolled.includes(x)).length : 0;
      const wt = rolled.concat(ts.filter(x => tDue(x) >= w.s && tDue(x) <= w.e)).filter(x => i===curIdx ? true : !rolled.includes(x)).filter((x, k, a) => a.indexOf(x)===k), gs = allGoals().filter(g => g.owner===p && gS(g)!=null && gS(g) <= w.e && (gE(g) ?? gS(g)) >= w.s);
      const d = wt.filter(isDone).length, open = i===curIdx || (curIdx<0 && wt.length && i===wks.findIndex(x => ts.some(y => tDue(y) >= x.s && tDue(y) <= x.e)));
      return `<details class="wk wkd"${open?' open':''}><summary><h3>${w.n > 0 ? 'Week ' + w.n + ' &middot; ' : 'Week of '}${md(w.s)} - ${md(w.e)}</h3>${i===curIdx?'<span class="pill warn">This week</span>':''}
        <span class="note">${wt.length ? `${d} of ${wt.length} task${wt.length===1?'':'s'} done` : 'No tasks'}${moved ? ` &middot; ${moved} unfinished moved to this week` : ''}${i===curIdx && rolled.length ? ` &middot; ${rolled.length} carried over` : ''}${gs.length ? ` &middot; ${gs.length} goal${gs.length===1?'':'s'} running` : ''}</span></summary>
        ${gs.length ? `<div class="wkchips">${gs.map(g => `<span class="chip" style="background:${AREA[g.area]||'var(--muted)'}">${esc(g.text.length>60?g.text.slice(0,58)+'...':g.text)}</span>`).join('')}</div>` : ''}
        ${wt.length ? wt.map(x => taskRow(x, canTick)).join('') : '<div class="note">Nothing due this week.</div>'}</details>`; }).join('');
    return h;
  }

  // ---------------------------------------------------------------- Quarter timeline
  function quarterHtml(p, locked){
    const q = planQ(), ts = pTasks(p, q), gs = pGoals(p, q).sort((a,b) => gS(a)-gS(b)), wks = qWeeks(q), t0 = today0();
    const rvB = window.ssReviewBtn ? window.ssReviewBtn(p) : '', rvH = rvB && V.qr ? window.ssReviewHtml(p) : '';
    const seg = rvB ? (rvH ? qSeg(0) : qSeg(q)).replace(/(<div class="seg"[^>]*>)/, (m) => m + rvB) : qSeg(q);
    let h = `<div class="planhd" style="margin-top:0">${seg}${window.ssQuarterPctHtml ? '' : sumBar(ts)}</div>`;
    if (rvH) return h + rvH;
    if (window.ssQuarterPctHtml){ const ws = qWeeks(q); if (ws.length) h += window.ssQuarterPctHtml(p, gs, ts, ws[0].s, ws[ws.length-1].e + DAY); }
    const pathQ = window.ssPathQHtml ? window.ssPathQHtml(p, q) : ''; h += pathQ;
    if (!gs.length && !ts.length) return pathQ ? h : h + `<div class="empty">No goals or tasks of yours run in ${QL[q-1].split(' (')[0]}.</div>`;
    const now = w => t0 >= w.s && t0 <= w.e ? ' class="now"' : '';
    h += `<div class="qg"><table><thead><tr><th scope="col">Goal</th>${wks.map(w => `<th scope="col"${now(w)}>${md(w.s)}</th>`).join('')}</tr></thead><tbody>`;
    h += gs.map(g => { const s = gS(g), e = gE(g) ?? s;
      return `<tr><th scope="row" style="font-weight:500;color:var(--ink)">${esc(g.text.length>48?g.text.slice(0,46)+'...':g.text)}</th>${wks.map(w => `<td${now(w)}>${s <= w.e && e >= w.s ? `<div class="bar" style="background:${AREA[g.area]||'var(--navy)'}" title="${esc(g.text)}"></div>` : ''}</td>`).join('')}</tr>`; }).join('');
    h += `<tr><th scope="row" style="font-weight:600;color:var(--ink)">Tasks due</th>${wks.map(w => { const wt = ts.filter(x => tDue(x) >= w.s && tDue(x) <= w.e), d = wt.filter(isDone).length;
      return `<td${now(w)}>${wt.length ? `<span class="cnt${d===wt.length?' ok':''}" title="${d} of ${wt.length} done">${wt.length}</span>` : ''}</td>`; }).join('')}</tr>`;
    h += `</tbody></table></div><p class="note">Each column is a week. Open <button class="link" type="button" data-mt="week">Week by week</button> to see and tick the tasks.</p>`;
    const canTick = EDIT || (locked && p===myPerson);
    h += gs.length ? `<h3 style="margin-top:14px">My goals this quarter</h3><p class="note" style="margin:0 0 6px">Tap a goal to see every step it takes to get there.</p>` + gs.map(g => {
      const st = allTasks().filter(x => x.goal===g.id && tDue(x)!=null).sort((a,b) => tDue(a)-tDue(b)), one = st.filter(x => !x.repeat), d = one.filter(isDone).length;
      const byW = {}; st.forEach(x => { const k = x.repeat ? 'Repeating' : 'Week of ' + md(tDue(x) - ((new Date(tDue(x)).getUTCDay()+6)%7)*DAY); (byW[k] = byW[k] || []).push(x); });
      const keys = Object.keys(byW).sort((a,b) => (a==='Repeating') - (b==='Repeating'));
      return `<details class="qgoal" data-qgoal="${esc(g.id)}"${openGoals.has(g.id)?' open':''}><summary>${goalCard(g)}<span class="qgsum">${st.length ? `${d} of ${one.length} steps done${st.length>one.length ? ` + ${st.length-one.length} repeating` : ''}` : 'No steps yet'} <span class="qgarrow" aria-hidden="true">&#9662;</span></span></summary>
        <div class="qgsteps">${st.length ? keys.map(k => `<div class="wk"><h3>${esc(k)}</h3>${byW[k].map(x => taskRow(x, canTick)).join('')}</div>`).join('') : '<div class="note">No tasks are linked to this goal yet.</div>'}</div></details>`; }).join('') : '';
    return h;
  }

  const openGoals = new Set();
  document.addEventListener('toggle', e => { const d = e.target; if (!d.dataset || !d.dataset.qgoal) return; d.open ? openGoals.add(d.dataset.qgoal) : openGoals.delete(d.dataset.qgoal); }, true);
  const qgCss = document.createElement('style');
  qgCss.textContent = `details.qgoal{margin:0 0 10px}details.qgoal>summary{list-style:none;cursor:pointer}details.qgoal>summary::-webkit-details-marker{display:none}
    .qgsum{display:block;margin:-4px 0 0;padding:8px 14px;font-size:13px;font-weight:600;color:var(--navy);background:var(--bg);border:1px solid var(--line);border-top:0;border-radius:0 0 12px 12px}
    details.qgoal[open] .qgarrow{display:inline-block;transform:rotate(180deg)}.qgsteps{padding:4px 0 0 12px;border-left:3px solid var(--line);margin:6px 0 0 6px}`;
  document.head.appendChild(qgCss);

  // ---------------------------------------------------------------- HR files
  // ---------------------------------------------------------------- position agreement + training roadmap (Me tab)
  // A person's seats: where they're listed as the holder, or (for a position like "New Business Development Rep") the seat it names.
  const seatsOf = p => (typeof SEATS !== 'undefined' ? SEATS : []).filter(s => s.y27 && s.y27.exists && ((s.y27.holders || []).some(h => h.name === p) || (s.pending || []).includes(p) || (p && String(s.title || '').toLowerCase().startsWith(String(p).toLowerCase()))));
  const seatById = id => (typeof SEATS !== 'undefined' ? SEATS : []).find(s => s.id === id);
  const roadGoal = (p, sid, ci) => allGoals().find(g => g.owner === p && g.road && g.road.seat === sid && +g.road.chunk === ci);
  let roadStart = {}, roadMsg = '';
  const nextMonday = () => { const t = today0(), wd = new Date(t).getUTCDay(); return ymd(t + ((8 - wd) % 7 || 7) * DAY); };
  function positionHtml(p, locked, em){
    const mine = seatsOf(p), own = !!em && em === ME_ID, ack = (prog(em).ack) || {};
    if (!mine.length) return `<div class="wk"><h3>${own ? 'My position' : esc(p) + "'s position"}</h3><div class="note">${own ? "You're not on the org chart yet. Ask Jessie." : esc(p) + ' is not on the org chart yet. Add them to a seat under Team \u2192 Org chart.'}</div></div>`;
    const li = a => (a && a.length) ? `<ul>${a.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="note" style="margin:4px 0 0">To be written.</p>';
    let h = '';
    mine.forEach(x => {
      const ag = x.agreement || [], when = ack[x.id];
      h += `<div class="wk"><h3>${own ? 'My job description & position agreement' : esc(p) + "'s job description & position agreement"}: ${esc(x.title)}</h3>
        <div class="k">Purpose</div><p style="margin:4px 0 8px">${esc(x.purpose || '') || '<span class="note">To be written.</span>'}</p>
        <div class="k">What this seat owns</div>${li(x.resp)}
        <div class="k" style="margin-top:8px">How we measure it</div>${li(x.kpis)}
        <div class="k" style="margin-top:8px">Pay range</div><p style="margin:4px 0 8px">${x.payRange ? '<b>' + esc(x.payRange) + '</b>' : '<span class="note">Coming soon</span>'}</p>
        <div class="k">Expectations &amp; agreement</div>${ag.length ? ag.map(t => `<p style="margin:4px 0 0">${esc(t)}</p>`).join('') : '<p class="note" style="margin:4px 0 0">To be written.</p>'}
        ${POL['pa_' + x.id] ? `<div class="k" style="margin-top:10px">Full position agreement</div>${polRow('pa_' + x.id, p, em)}` : ag.length ? `<p style="margin:10px 0 0">${when ? `<span class="pill good">\u2713 Agreed ${esc(md(D(when.slice(0,10))))}</span>` : own ? `<button class="act" type="button" data-agree="${esc(x.id)}">I've read this and agree</button>` : '<span class="pill warn">Not signed off yet</span>'}</p>` : ''}</div>`;
      (NEXT[x.id] || []).map(seatById).filter(Boolean).forEach(n => {
        const road = n.roadmap || [];
        h += `<div class="wk"><h3>${own ? 'My next step' : 'Next step'}: ${esc(n.title)}${n.roadmapDraft ? ' <span class="pill warn">Draft, not final</span>' : ''}</h3>`
          + (n.roadmapDraft ? `<p class="note" style="margin:0 0 6px">This roadmap is still a draft. It may change before it's used, and nothing is assigned from it yet.</p>` : '');
        if (!road.length){ h += `<div class="note">The roadmap for ${esc(n.title)} hasn't been written yet.${EDIT ? ' Write it on the org chart: Team \u2192 Org chart \u2192 ' + esc(n.title) + ' \u2192 Edit this seat.' : ''}</div></div>`; return; }
        h += road.map((c, ci) => { const g = roadGoal(p, n.id, ci);
          let st = '';
          if (g){ const ts = allTasks().filter(t => t.goal === g.id && t.owner === p), dn = ts.filter(t => isDone(t)).length;
            st = `<span class="pill ${ts.length && dn === ts.length ? 'good' : 'warn'}">${ts.length && dn === ts.length ? 'Done' : `In progress: ${dn} of ${ts.length}`}</span> <span class="note">started ${esc(md(D(g.start)))}</span>`; }
          else if (EDIT && em && !n.roadmapDraft) st = `<span class="roadas"><input type="date" data-rstart="${esc(n.id)}:${ci}" value="${esc(roadStart[n.id + ':' + ci] || nextMonday())}" aria-label="Start date"> <button class="act" type="button" data-rassign="${esc(n.id)}:${ci}">Assign to ${esc(p)}</button></span>`;
          else st = '<span class="pill mute">Not started</span>';
          return `<div class="prow"><div class="tx"><b>${esc(c.title)}</b> <span class="note">${c.items.length} item${c.items.length === 1 ? '' : 's'} over ${Math.max(1, ...c.items.map(i => i.w))} week${Math.max(1, ...c.items.map(i => i.w)) === 1 ? '' : 's'}</span><div style="margin-top:4px">${st}</div>
            <details><summary class="note">See the weeks</summary>${[...new Set(c.items.map(i => i.w))].sort((a,b) => a-b).map(w => `<div style="margin:4px 0"><span class="k">Week ${w}</span><ul style="margin:2px 0 0;padding-left:18px">${c.items.filter(i => i.w === w).map(i => `<li>${esc(i.text)}</li>`).join('')}</ul></div>`).join('')}</details></div></div>`; }).join('');
        h += `<p class="status" id="roadSt">${esc(roadMsg)}</p></div>`;
      });
    });
    return h;
  }
  async function assignRoad(p, sid, ci, start){
    const n = seatById(sid), c = n && (n.roadmap || [])[ci]; if (!c) return;
    if (n.roadmapDraft){ roadMsg = 'This roadmap is still a draft. Untick Draft on the seat before assigning it.'; return; }
    if (roadGoal(p, sid, ci)){ roadMsg = 'Already assigned.'; return; }
    const s0 = D(start), weeks = Math.max(1, ...c.items.map(i => i.w)), em = emailFor(p);
    const end = ymd(s0 + (Math.max(13, weeks) * 7 - 3) * DAY);   // a chunk is a 90-day block
    const r = await DB.collection('goals').add({text: `${n.title} roadmap: ${c.title}`, owner: p, area: 'Team', start, end, status: 'Not started', progress: 0, assigned: ymd(Date.now()), road: {seat: sid, chunk: ci}});
    const gid = r && r.id; if (!gid) throw new Error('no id');
    for (const it of c.items){ const wk = s0 + (it.w - 1) * 7 * DAY;
      await DB.collection('tasks').add({goal: gid, text: it.text, owner: p, toEmail: em, due: ymd(wk + 4 * DAY), week: ymd(wk), note: `Roadmap: ${n.title}`, done: false,
        assigned: ymd(Date.now()), created: new Date().toISOString(), by: '', byName: 'Training roadmap'}); }
    roadMsg = `\u2713 ${c.title} is on ${p}'s plan, starting ${md(s0)}: ${c.items.length} task${c.items.length === 1 ? '' : 's'} over ${weeks} week${weeks === 1 ? '' : 's'}.`;
  }
  document.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.rstart) roadStart[t.dataset.rstart] = t.value; });
  document.addEventListener('click', async e => {
    const a = e.target.closest('[data-agree],[data-rassign]'); if (!a) return;
    if (a.dataset.agree){ a.disabled = true; try { await saveProg({ack: {...(prog(ME_ID).ack || {}), [a.dataset.agree]: new Date().toISOString()}}); } catch(err){ a.disabled = false; } renderMe(); return; }
    if (!EDIT) return;
    const [sid, ci] = a.dataset.rassign.split(':'), p = V.me || myPerson, inp = document.querySelector(`[data-rstart="${a.dataset.rassign}"]`);
    const start = (inp && inp.value) || nextMonday();
    if (new Date(D(start)).getUTCDay() !== 1){ roadMsg = 'Pick a Monday to start, so the weeks line up with the plan.'; renderMe(); return; }
    a.disabled = true; a.textContent = 'Assigning\u2026'; roadMsg = '';
    try { await assignRoad(p, sid, +ci, start); } catch(err){ roadMsg = 'That did not save. Try again.'; }
    renderMe();
  });
  function hrHtml(p, locked, em){
    const polTitles = Object.values(POL).map(x => x.title);
    const company = HR.filter(d => d.for==='all' && !polTitles.includes(d.title)), mine = em ? HR.filter(d => d.for===em) : [];
    const row = d => { const u = safeUrl(d.url);
      return `<div class="hrrow"><div class="tx"><b>${esc(d.title)}</b><div class="note">${esc(d.kind||'')}${d.note?' &middot; '+esc(d.note):''}</div></div>
        ${d.open && window.ssOpenBtn ? `<button class="link open" type="button" data-opendoc="${esc(d.open)}">Open</button>` : u ? `<a class="open" href="${esc(u)}" target="_blank" rel="noopener">Open</a>` : '<span class="note">No link yet</span>'}
        ${EDIT ? `<button class="link" type="button" data-hrdel="${esc(d.id)}">Remove</button>` : ''}</div>`; };
    const group = list => KINDS.filter(k => list.some(d => (d.kind||'Other')===k)).map(k => list.filter(d => (d.kind||'Other')===k).map(row).join('')).join('');
    // The seat's job description and position agreement, listed as documents. Built from the seat, so always current.
    const sdocs = seatsOf(p).flatMap(x => [['jd', 'Job description', x], ['pa', 'Position agreement', x]]);
    const srow = ([w, k, x]) => w === 'pa' && POL['pa_' + x.id] ? polRow('pa_' + x.id, p, em) : `<div class="hrrow"><div class="tx"><b>${esc(k)}: ${esc(x.title)}</b><div class="note">${esc(k)} &middot; kept current from the org chart</div></div>
        <button class="link open" type="button" data-posdoc="${esc(x.id)}|${w}|${esc(p)}">Open</button></div>`;
    let h = (window.ssPathHtml ? window.ssPathHtml(p) : '') + positionHtml(p, locked, em);
    h += `<p class="note" style="max-width:80ch">${locked ? 'Your documents from Supersun. They open in Google Drive; if one says you need access, tell Jessie.' : `What ${esc(p)} sees under HR files: the company documents plus their own.`}</p>`;
    h += `<div class="wk hrsec"><h3>${locked ? 'My documents' : esc(p) + "'s documents"}</h3>${sdocs.map(srow).join('')}${mine.length ? group(mine) : sdocs.length ? '' : `<div class="note">${em ? 'Nothing here yet.' : esc(p) + " isn't on the team list yet."}</div>`}</div>`;
    const pols = POLKEYS.filter(k => POL[k]);
    h += `<div class="wk hrsec"><h3>Company documents (everyone)</h3>${pols.map(k => polRow(k, p, em)).join('')}${company.length ? group(company) : pols.length ? '' : '<div class="note">Nothing here yet.</div>'}</div>`;
    if (EDIT) h += `<div class="editor" style="margin-top:12px"><div class="wide" style="grid-column:1/-1"><h3 style="margin:0">Add a document</h3><span class="note">Paste a Google Drive link. In Drive, share the file with the person's email too, or they won't be able to open it.</span></div>
      <label>Title<input type="text" id="hrTitle" value="${esc(hrDraft.title)}" placeholder="Position agreement"></label>
      <label>Link<input type="url" id="hrUrl" value="${esc(hrDraft.url)}" placeholder="https://docs.google.com/..."></label>
      <label>Type<select id="hrKind">${KINDS.map(k => `<option${k===hrDraft.kind?' selected':''}>${k}</option>`).join('')}</select></label>
      <label>Who sees it<select id="hrFor"><option value="all"${hrDraft.for==='all'?' selected':''}>Everyone</option>${em ? `<option value="me"${hrDraft.for==='me'?' selected':''}>Only ${esc(p)} (and leaders)</option>` : ''}</select></label>
      <div class="btns"><button class="act" type="button" id="hrAdd">Add document</button></div></div><p class="status" id="hrSt"></p>`;
    return h;
  }

  // A clean, printable page for a seat's job description or position agreement (Print / save as PDF).
  function openPosDoc(sid, which, p){
    const x = seatById(sid); if (!x) return;
    const li = a => (a && a.length) ? `<ul>${a.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="pdmute">To be written.</p>';
    const em = emailFor(p), when = em ? ((prog(em).ack || {})[sid]) : null;
    const reports = (seatById((x.y27 || {}).parent) || {}).title || '';
    let body = `<p class="pdco">Supersun Electrical Services</p><h1>${esc(x.title)}</h1><p class="pdsub">${which === 'jd' ? 'Job description' : 'Position agreement'}${p && p !== x.title ? ' &middot; ' + esc(p) : ''}</p>
      <h2>Purpose</h2><p>${esc(x.purpose || '') || '<span class="pdmute">To be written.</span>'}</p>`;
    if (which === 'jd' && x.jdMd){   // a full written job description (e.g. the one sent to candidates) replaces the summary
      body = `<p class="pdco">Supersun Electric</p><p class="pdsub">Job description${p && p !== x.title ? ' &middot; ' + esc(p) : ''}</p>` + mdHtml(x.jdMd);
    } else if (which === 'jd'){
      body += `<h2>What this seat owns</h2>${li(x.resp)}<h2>How we measure it</h2>${li(x.kpis)}
        <h2>Pay range</h2><p>${x.payRange ? esc(x.payRange) : '<span class="pdmute">Coming soon</span>'}</p>
        ${reports || x.dotted ? `<h2>Reports to</h2><p>${esc(reports)}${x.dotted ? '<br>' + esc(x.dotted) : ''}</p>` : ''}`;
    } else {
      body += `<h2>Expectations &amp; agreement</h2>${(x.agreement || []).length ? x.agreement.map(t => `<p>${esc(t)}</p>`).join('') : '<p class="pdmute">To be written.</p>'}
        <h2>Pay range</h2><p>${x.payRange ? esc(x.payRange) : '<span class="pdmute">Coming soon</span>'}</p>
        <h2>Sign-off</h2><p>${when ? 'Agreed in the Supersun Team app on ' + esc(new Date(when).toLocaleDateString('en-US', {month: 'long', day: 'numeric', year: 'numeric'})) + '.' : 'Not signed off yet. Sign off under Me \u2192 Position & files.'}</p>`;
    }
    let d = $('posDoc'); if (!d){ d = document.createElement('div'); d.id = 'posDoc'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); document.body.appendChild(d); }
    d.innerHTML = `<div class="pdbtns"><button class="act" type="button" id="pdPrint">Print / save as PDF</button><button class="ghost" type="button" id="pdClose">Close</button></div><article>${body}</article>`;
    d.hidden = false; document.body.classList.add('pdopen'); $('pdClose').focus();
  }
  const pdCss = document.createElement('style');
  pdCss.textContent = `#posDoc{position:fixed;inset:0;z-index:100;background:#fff;color:#1d2633;overflow:auto;padding:20px}
    #posDoc article{max-width:720px;margin:0 auto;font-size:15px;line-height:1.5} #posDoc h1{font-size:26px;margin:4px 0 2px} #posDoc h2{font-size:16px;margin:20px 0 4px;border-bottom:1px solid #ddd;padding-bottom:3px}
    #posDoc .pdco{font-weight:700;color:#b07d10;margin:0} #posDoc .pdsub{color:#666;margin:0 0 8px} #posDoc .pdmute{color:#888} #posDoc ul{margin:4px 0;padding-left:20px}
    #posDoc .pdbtns{max-width:720px;margin:0 auto 12px;display:flex;gap:8px;justify-content:flex-end}
    #posDoc h3{font-size:15px;margin:14px 0 4px} #posDoc table{border-collapse:collapse;margin:8px 0;font-size:14px} #posDoc th,#posDoc td{border:1px solid #ddd;padding:6px 8px;text-align:left;vertical-align:top}
    #posDoc .pdnote{background:#fff8e6;border-left:3px solid #e8a317;padding:4px 12px;margin:10px 0} #posDoc .pdsign{margin-top:24px;border-top:2px solid #1d2633;padding-top:6px}
    #posDoc .pdchk{display:flex;gap:8px;align-items:flex-start;margin:10px 0;font-weight:600} #posDoc .pdchk input{width:20px;height:20px;margin-top:2px}
    #posDoc .pdname{display:flex;flex-direction:column;gap:4px;max-width:360px;font-size:13px;color:#555} #posDoc .pdname input{font:inherit;font-size:16px;padding:8px 10px;border:1px solid #bbb;border-radius:8px}
    @media print{ body.pdopen > *:not(#posDoc){display:none!important} #posDoc{position:static;padding:0} #posDoc .pdbtns{display:none} }`;
  document.head.appendChild(pdCss);
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-posdoc]'); if (o){ const [sid, w, p] = o.dataset.posdoc.split('|'); openPosDoc(sid, w, p); return; }
    if (e.target.id === 'pdPrint'){ window.print(); return; }
    if (e.target.id === 'pdClose'){ const d = $('posDoc'); if (d) d.hidden = true; document.body.classList.remove('pdopen'); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('pdopen')){ $('posDoc').hidden = true; document.body.classList.remove('pdopen'); } });

  // ---------------------------------------------------------------- signing the handbook and How We Work Together
  // Each person signs in the app (name + time stamp, in their own progress doc). That pings Jessie with a task;
  // her countersignature (time-stamped) goes in signoffs/<their email>. A new version of a document needs a new signature.
  const POLKEYS = ['handbook', 'howwework'];
  const stamp = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('en-US', {month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short'}); };
  function polState(key, em){
    const P = POL[key] || {}, sg = ((prog(em).signed) || {})[key], cs = ((SIGNOFF[em] || {})[key]);
    const signed = !!(sg && sg.v === P.version), counter = signed && cs && cs.v === P.version ? cs : null;
    return {signed, sg, counter, old: !!(sg && sg.v !== P.version)};
  }
  function polRow(key, p, em){
    const P = POL[key], st = em ? polState(key, em) : {};
    const chip = !em ? '' : P.review && !st.signed ? '<span class="pill warn">For review, nothing to sign yet</span>' : st.counter ? '<span class="pill good">Signed + countersigned</span>' : st.signed ? '<span class="pill warn">Signed, waiting for Jessie</span>' : st.old ? '<span class="pill bad">New version: sign again</span>' : '<span class="pill bad">Not signed yet</span>';
    return `<div class="hrrow"><div class="tx"><b>${esc(P.title)}</b><div class="note">Version ${esc(P.version)} ${P.review ? '' : '&middot; signed in the app '}${chip}</div></div>
      <button class="link open" type="button" data-pol="${key}|${esc(p)}">Open</button></div>`;
  }
  function mdHtml(md){
    const inl = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
    const out = []; let list = null, quote = [], table = null;
    const flush = () => { if (list){ out.push(`<${list.t}>${list.items.map(i => `<li>${inl(i)}</li>`).join('')}</${list.t}>`); list = null; }
      if (quote.length){ out.push(`<div class="pdnote">${quote.map(q => q ? `<p>${inl(q)}</p>` : '').join('')}</div>`); quote = []; }
      if (table){ const [hd, ...rows] = table.filter(r => !/^\s*\|?\s*-{3}/.test(r)); const cells = r => r.replace(/^\s*\||\|\s*$/g, '').split('|').map(c => c.trim());
        out.push(`<table><tr>${cells(hd).map(c => `<th>${inl(c)}</th>`).join('')}</tr>${rows.map(r => `<tr>${cells(r).map(c => `<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</table>`); table = null; } };
    md.split('\n').forEach(line => { const l = line.trimEnd();
      if (/^\|/.test(l)){ if (!table){ flush(); table = []; } table.push(l); return; } else if (table) flush();
      if (/^>/.test(l)){ if (list) flush(); quote.push(l.replace(/^>\s?/, '')); return; } else if (quote.length) flush();
      let m;
      if ((m = l.match(/^(#{1,3})\s+(.*)$/))){ flush(); const n = m[1].length; out.push(`<h${n}>${inl(m[2])}</h${n}>`); return; }
      if ((m = l.match(/^\s*-\s+(.*)$/))){ if (!list || list.t !== 'ul'){ flush(); list = {t: 'ul', items: []}; } list.items.push(m[1]); return; }
      if ((m = l.match(/^\s*\d+\.\s+(.*)$/))){ if (!list || list.t !== 'ol'){ flush(); list = {t: 'ol', items: []}; } list.items.push(m[1]); return; }
      if (!l.trim()){ flush(); return; }
      flush(); out.push(`<p>${inl(l)}</p>`); });
    flush(); return out.join('');
  }
  let polOpen = null;   // {key, p, em}
  function openPolicy(key, p){
    const P = POL[key]; if (!P) return;
    const em = (p === myPerson) ? ME_ID : emailFor(p), own = !!em && em === ME_ID;
    polOpen = {key, p, em};
    const st = em ? polState(key, em) : {};
    let foot = '';
    if (st.signed){
      foot = `<p><b>Signed by ${esc(st.sg.name || p)}</b> on ${esc(stamp(st.sg.at))}.</p>`
        + (st.counter ? `<p><b>Countersigned by ${esc(st.counter.byName || 'Jessie')}</b> for Supersun Electric on ${esc(stamp(st.counter.at))}.</p>`
          : EDIT && !own ? `<p><button class="act" type="button" id="polCounter">Countersign as ${esc(myPerson)}</button></p>` : '<p class="pdmute">Waiting for Jessie to countersign.</p>');
    } else if (P.review){   // shared to read ahead of time: no Sign button until a leader removes "review" from the policy
      foot = `<p class="pdmute">${esc(P.review)}</p>`;
    } else if (own){
      foot = `${st.old ? '<p class="pdmute">This document has changed since you last signed it. Please read it and sign the new version.</p>' : ''}
        <label class="pdchk"><input type="checkbox" id="polAgree"> I have read this document in full and agree to it.</label>
        <label class="pdname">Type your full name<input type="text" id="polName" autocomplete="name" value="${esc(myPerson)}"></label>
        <p><button class="act" type="button" id="polSign">Sign</button> <span class="pdmute" id="polSt"></span></p>`;
    } else foot = `<p class="pdmute">${esc(p)} hasn't signed this version yet.</p>`;
    let d = $('posDoc'); if (!d){ d = document.createElement('div'); d.id = 'posDoc'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); document.body.appendChild(d); }
    d.innerHTML = `<div class="pdbtns"><button class="act" type="button" id="pdPrint">Print / save as PDF</button><button class="ghost" type="button" id="pdClose">Close</button></div>
      <article><p class="pdco">Supersun Electric</p><p class="pdsub">Version ${esc(P.version)}${p ? ' &middot; ' + esc(p) : ''}</p>${mdHtml((P.md || '').replace(/\{\{start\}\}/g, window.ssOnbStart ? new Date(window.ssOnbStart + 'T12:00:00').toLocaleDateString('en-US', {month: 'long', day: 'numeric', year: 'numeric'}) : 'as set in your offer'))}<div class="pdsign"><h2>Signatures</h2>${foot}</div></article>`;
    d.hidden = false; document.body.classList.add('pdopen'); d.scrollTop = 0;
  }
  async function signPolicy(){
    const o = polOpen; if (!o) return; const P = POL[o.key], st = $('polSt');
    if (!$('polAgree').checked){ st.textContent = 'Tick the box to confirm you read it.'; return; }
    const name = $('polName').value.trim(); if (name.length < 3){ st.textContent = 'Type your full name.'; return; }
    $('polSign').disabled = true; st.textContent = 'Signing\u2026';
    const at = new Date().toISOString();
    try {
      await saveProg({signed: {...(prog(ME_ID).signed || {}), [o.key]: {v: P.version, at, name}}});
      // Signing also checks off the task that sent them here.
      const mineT = TASKS.filter(t => t.owner === myPerson && (t.links || []).some(l => l[1] === 'pol:' + o.key) && !isDone({...t, _c: 'tasks'}));
      if (mineT.length){ const c = prog(ME_ID), dn = {...(c.done || {})}, don = {...(c.doneOn || {})}; mineT.forEach(t => { dn['tasks/' + t.id] = true; don['tasks/' + t.id] = ymd(today0()); });
        await saveProg({done: dn, doneOn: don});
        mineT.forEach(t => { if (EDIT || t.toEmail === ME_ID) DB.collection('tasks').doc(t.id).update({done: true, doneOn: ymd(today0())}).catch(() => {}); }); }
      const jEm = emailFor('Jessie');
      if (ME_ID === jEm){   // Jessie signing her own copy: her signature is the company's too
        await DB.collection('signoffs').doc(ME_ID).set({...(SIGNOFF[ME_ID] || {}), [o.key]: {v: P.version, at, by: ME_ID, byName: myPerson}});
      } else {
        const today = ymd(today0()), mon = ymd(today0() - ((new Date(today0()).getUTCDay() + 6) % 7) * DAY);
        await DB.collection('tasks').add({goal: '', text: `Countersign ${myPerson}'s ${P.title}`, owner: 'Jessie', toEmail: jEm, due: today, week: mon,
          note: `${myPerson} signed it ${stamp(at)}. Countersign from the "Waiting for your signature" box on your Today.`, done: false,
          assigned: today, created: at, by: ME_ID, byName: myPerson, sig: {key: o.key, email: ME_ID}});
      }
      openPolicy(o.key, o.p);
    } catch(err){ $('polSign').disabled = false; st.textContent = 'That did not save. Try again.'; }
  }
  async function counterPolicy(){
    const o = polOpen; if (!o || !EDIT) return; const P = POL[o.key], b = $('polCounter');
    b.disabled = true; b.textContent = 'Countersigning\u2026';
    const at = new Date().toISOString();
    try {
      await DB.collection('signoffs').doc(o.em).set({...(SIGNOFF[o.em] || {}), [o.key]: {v: P.version, at, by: ME_ID, byName: myPerson}});
      SIGNOFF[o.em] = {...(SIGNOFF[o.em] || {}), [o.key]: {v: P.version, at, by: ME_ID, byName: myPerson}};
      for (const t of TASKS.filter(t => t.sig && t.sig.key === o.key && t.sig.email === o.em && !t.done)) await DB.collection('tasks').doc(t.id).update({done: true}).catch(() => {});
      openPolicy(o.key, o.p); renderMe();
    } catch(err){ b.disabled = false; b.textContent = 'That did not save. Try again.'; }
  }
  // Leaders: who signed and is waiting for a countersignature.
  function waitingHtml(){
    if (!EDIT) return '';
    const rows = [];
    Object.keys(PROG).forEach(em => Object.keys(POL).forEach(k => { if (em === ME_ID) return; const st = polState(k, em);
      if (st.signed && !st.counter) rows.push({em, k, who: nameOf(em) || em, at: st.sg.at}); }));
    if (!rows.length) return '';
    return `<div class="wk newfor"><h3>Waiting for your signature</h3>${rows.map(r => `<div class="prow"><div class="tx"><b>${esc(r.who)}: ${esc(POL[r.k].title)}</b><div class="note">Signed ${esc(stamp(r.at))}</div></div>
      <button class="act" type="button" data-pol="${r.k}|${esc(r.who)}">Open + countersign</button></div>`).join('')}</div>`;
  }
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-pol]'); if (o){ const [k, p] = o.dataset.pol.split('|'); openPolicy(k, p); return; }
    if (e.target.id === 'polSign'){ signPolicy(); return; }
    if (e.target.id === 'polCounter'){ counterPolicy(); return; }
  });


  // ---------------------------------------------------------------- Idea log
  // Each person's own list of issues, opportunities and initiatives (collection "ideas", one doc per email).
  // Only that person and leaders can read it. Flag items for the weekly Lion Meeting; flag initiatives for 90-day planning,
  // where a leader can turn one into a goal on that person's growth plan.
  const IKIND = {issue: ['Issue', 'Something in the way that needs solving'], opp: ['Opportunity', 'Something we could do better, or a chance to win'], init: ['Initiative', 'An idea you want to add to your growth plan']};
  const ISTAT = [['open','Open'],['working','Working on it'],['done','Solved / done'],['plan','Added to growth plan'],['drop','Dropped']];
  const iLive = i => !['done','plan','drop'].includes(i.status || 'open');
  window.ssRepOn = repOn; window.ssIdeasAll = () => IDEAS;
  window.ssIdeaRow = (i, own) => ideaRow(i, own); window.ssIdeaLive = i => iLive(i);
  const ideasOf = em => ((em && IDEAS[em]) || {}).items || [];
  let ideaDraft = {kind: 'issue', text: '', note: ''}, ideaMsg = '', ideaOpen = '';
  function ideaRow(i, own){
    const k = IKIND[i.kind] || IKIND.issue, st = (ISTAT.find(s => s[0] === (i.status || 'open')) || ISTAT[0])[1];
    const lt = x => new Date(x).toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
    const meta = [`Added ${lt(i.at)}`]; if (i.upd && i.upd.slice(0,10) !== i.at.slice(0,10)) meta.push(`updated ${lt(i.upd)}`); if (i.rev) meta.push(`last talked through at a Lion Meeting ${lt(i.rev)}`);
    const flags = (i.lion ? ' <span class="pill warn">Lion Meeting</span>' : '') + (i.plan ? ' <span class="pill good">90-day planning</span>' : '');
    let h = `<div class="prow idea" data-iid="${esc(i.id)}"><div class="tx"><span class="pill mute">${k[0]}</span>${flags} <b>${esc(i.text)}</b>
      ${i.note ? `<div class="note" style="white-space:pre-wrap">${esc(i.note)}</div>` : ''}<div class="note">${esc(st)} &middot; ${meta.join(' &middot; ')}</div>`;
    if (own){
      h += `<div class="ibtns">
        <button type="button" class="ghost" data-idea="${esc(i.id)}" data-act="lion" aria-pressed="${!!i.lion}">${i.lion ? '&#10003; On Lion Meeting list' : 'Bring to Lion Meeting'}</button>
        ${i.kind === 'init' ? `<button type="button" class="ghost" data-idea="${esc(i.id)}" data-act="plan" aria-pressed="${!!i.plan}">${i.plan ? '&#10003; On 90-day planning list' : 'Bring to 90-day planning'}</button>` : ''}
        ${i.lion ? `<button type="button" class="ghost" data-idea="${esc(i.id)}" data-act="rev">Talked through today</button>` : ''}
        <label class="note">Status <select data-istat="${esc(i.id)}">${ISTAT.map(([v,l]) => `<option value="${v}"${(i.status || 'open') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        <button type="button" class="link" data-idea="${esc(i.id)}" data-act="edit">${ideaOpen === i.id ? 'Close notes' : 'Notes / next step'}</button>
        <button type="button" class="link" data-idea="${esc(i.id)}" data-act="del">Delete</button></div>`;
      if (ideaOpen === i.id) h += `<div class="addrow"><textarea id="ideaNote" rows="3" style="flex:1;min-width:200px;font:inherit" placeholder="What you've learned, what you'll try next">${esc(i.note || '')}</textarea><button type="button" class="act" data-idea="${esc(i.id)}" data-act="savenote">Save notes</button></div>`;
    }
    return h + '</div></div>';
  }
  function ideasHtml(p, locked, em){
    const own = !!em && em === ME_ID, items = ideasOf(em).slice().sort((a,b) => String(b.upd || b.at).localeCompare(String(a.upd || a.at)));
    const live = items.filter(iLive), closed = items.filter(i => !iLive(i));
    let h = `<p class="note">${own ? 'Your own log of issues, opportunities and initiatives you are working on. Only you and leadership can see it.' : `${esc(p)}'s idea log. Only ${esc(p)} and leadership can see it. View only.`}
      Flag items to review each week at the Lion Meeting, and bring initiatives to your 90-day planning to add them to your growth plan.</p>`;
    if (own) h += `<div class="wk"><h3 style="margin:0 0 6px">Add to my log</h3>
      <div class="tkform"><label>Type<select id="ideaKind">${Object.entries(IKIND).map(([v,[l]]) => `<option value="${v}"${ideaDraft.kind === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="wide">What is it?<input type="text" id="ideaText" maxlength="300" value="${esc(ideaDraft.text)}" placeholder="${esc(IKIND[ideaDraft.kind][1])}"></label>
      <label class="wide">Notes (optional)<textarea id="ideaNew" rows="2" style="font:inherit" placeholder="Why it matters, what you've tried, what you need">${esc(ideaDraft.note)}</textarea></label></div>
      <div class="addrow"><button type="button" class="act" id="ideaAdd">Add</button><span class="status" id="ideaSt">${esc(ideaMsg)}</span></div></div>`;
    const lion = live.filter(i => i.lion), plan = live.filter(i => i.kind === 'init' && i.plan);
    h += `<div class="wk"><h3 style="margin:0">For this week's Lion Meeting (${lion.length})</h3>${lion.length ? lion.map(i => ideaRow(i, own)).join('') : `<div class="note">${own ? 'Nothing flagged. Tap "Bring to Lion Meeting" on an item to talk it through this week.' : 'Nothing flagged for the Lion Meeting.'}</div>`}</div>`;
    h += `<div class="wk"><h3 style="margin:0">For 90-day planning (${plan.length})</h3>${plan.length ? plan.map(i => ideaRow(i, own)).join('') : `<div class="note">${own ? 'Flag an initiative with "Bring to 90-day planning" and it shows up here and for leadership when we plan the next quarter.' : 'No initiatives flagged for 90-day planning.'}</div>`}</div>`;
    const rest = live.filter(i => !i.lion && !(i.kind === 'init' && i.plan));
    h += Object.keys(IKIND).map(k => { const l = rest.filter(i => (i.kind || 'issue') === k); return l.length ? `<div class="wk"><h3 style="margin:0">${IKIND[k][0]}s (${l.length})</h3>${l.map(i => ideaRow(i, own)).join('')}</div>` : ''; }).join('');
    if (!items.length) h += `<div class="empty">${own ? 'Your log is empty. Add the first issue, opportunity or initiative above.' : esc(p) + ' has not added anything yet.'}</div>`;
    if (closed.length) h += `<details class="wk"><summary><b>Closed (${closed.length})</b> <span class="note">solved, added to a growth plan, or dropped</span></summary>${closed.map(i => ideaRow(i, own)).join('')}</details>`;
    return h;
  }
  async function saveIdeas(items){ const next = {person: myPerson, items}; IDEAS[ME_ID] = next; await DB.collection('ideas').doc(ME_ID).set(next); }
  // Quick add from anywhere: a lightbulb button on every screen opens a small form that saves to your own log.
  (function quickIdea(){
    const st = document.createElement('style');
    st.textContent = `#ideaFab{position:fixed;right:16px;bottom:24px;z-index:70;display:flex;align-items:center;gap:6px;border:0;border-radius:24px;padding:11px 16px;background:var(--sun);color:var(--navy);font:inherit;font-weight:700;font-size:14px;box-shadow:0 3px 12px rgba(0,0,0,.18);cursor:pointer}
      #ideaFab svg{width:18px;height:18px}
      @media (max-width:899px){#ideaFab{bottom:calc(72px + env(safe-area-inset-bottom,0px));right:12px;padding:10px 14px}}
      #ideaDlg{border:1px solid var(--line);border-radius:14px;padding:18px;width:min(440px,calc(100vw - 32px));background:var(--panel);color:var(--ink)}
      #ideaDlg::backdrop{background:rgba(10,20,40,.35)}
      #ideaDlg h3{margin:0 0 10px}#ideaDlg label{display:block;font-size:13px;font-weight:600;margin:10px 0 4px}
      #ideaDlg select,#ideaDlg input,#ideaDlg textarea{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:9px 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:inherit}
      #ideaDlg .row{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;align-items:center}`;
    document.head.appendChild(st);
    const fab = document.createElement('button'); fab.id = 'ideaFab'; fab.type = 'button'; fab.hidden = true;
    fab.setAttribute('aria-label', 'Add to my Idea log');
    fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>Idea';
    const dlg = document.createElement('dialog'); dlg.id = 'ideaDlg';
    dlg.innerHTML = `<form method="dialog" id="qiForm"><h3>Add to my Idea log</h3>
      <label for="qiKind">Type</label><select id="qiKind">${Object.entries(IKIND).map(([v,[l,d]]) => `<option value="${v}">${l}: ${d.toLowerCase()}</option>`).join('')}</select>
      <label for="qiText">What is it?</label><input id="qiText" maxlength="300" autocomplete="off">
      <label for="qiNote">Notes (optional)</label><textarea id="qiNote" rows="2"></textarea>
      <label class="note" style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="qiLion" style="width:auto"> Bring to this week's Lion Meeting</label>
      <div class="row"><span class="status" id="qiSt"></span><button type="button" class="ghost" id="qiCancel">Cancel</button><button type="submit" class="act" id="qiSave">Add</button></div></form>`;
    document.body.append(fab, dlg);
    const show = () => { fab.hidden = !ME_ID || COACH || V.view === 'chat' || V.mt === 'ideas' && V.view === 'me' && (!V.me || V.me === myPerson); };
    setInterval(show, 800);
    fab.onclick = () => { $('qiSt').textContent = ''; dlg.showModal(); $('qiText').focus(); };
    $('qiCancel').onclick = () => dlg.close();
    $('qiForm').onsubmit = async e => { e.preventDefault();
      const text = $('qiText').value.trim(); if (!text){ $('qiSt').textContent = 'Write what it is first.'; return; }
      const now = new Date().toISOString(), b = $('qiSave'); b.disabled = true;
      try { await saveIdeas(ideasOf(ME_ID).concat({id: 'i' + Date.now().toString(36), kind: $('qiKind').value, text, note: $('qiNote').value.trim(), status: 'open', lion: $('qiLion').checked, plan: false, at: now, upd: now}));
        $('qiText').value = ''; $('qiNote').value = ''; $('qiLion').checked = false; dlg.close(); if (typeof renderMe === 'function' && V.view === 'me') renderMe(); }
      catch(err){ $('qiSt').textContent = 'That did not save. Try again.'; }
      b.disabled = false; };
  })();
  async function editIdea(id, patch){ const items = ideasOf(ME_ID).map(i => i.id === id ? {...i, ...patch, upd: new Date().toISOString()} : i); await saveIdeas(items); }
  document.addEventListener('click', async e => {
    const b = e.target.closest('#ideaAdd,[data-idea]'); if (!b || !ME_ID) return;
    if (b.id === 'ideaAdd'){
      const text = $('ideaText').value.trim(), note = $('ideaNew').value.trim(), kind = $('ideaKind').value;
      if (!text){ $('ideaSt').textContent = 'Write what it is first.'; return; }
      const now = new Date().toISOString();
      b.disabled = true;
      try { await saveIdeas(ideasOf(ME_ID).concat({id: 'i' + Date.now().toString(36), kind, text, note, status: 'open', lion: false, plan: false, at: now, upd: now}));
        ideaDraft = {kind, text: '', note: ''}; ideaMsg = 'Added to your log.'; }
      catch(err){ ideaMsg = 'That did not save. Try again.'; }
      document.activeElement.blur(); renderMe(); return; }
    const id = b.dataset.idea, i = ideasOf(ME_ID).find(x => x.id === id); if (!i) return;
    const act = b.dataset.act; ideaMsg = '';
    try {
      if (act === 'lion') await editIdea(id, {lion: !i.lion});
      else if (act === 'plan') await editIdea(id, {plan: !i.plan});
      else if (act === 'rev') await editIdea(id, {rev: new Date().toISOString()});
      else if (act === 'edit'){ ideaOpen = ideaOpen === id ? '' : id; }
      else if (act === 'savenote'){ await editIdea(id, {note: $('ideaNote').value.trim()}); ideaOpen = ''; }
      else if (act === 'del'){ if (b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'Delete for good? Tap again'; return; }
        await saveIdeas(ideasOf(ME_ID).filter(x => x.id !== id)); }
    } catch(err){ ideaMsg = 'That did not save. Try again.'; }
    document.activeElement.blur(); renderMe();
  });
  document.addEventListener('input', e => { if (e.target.id === 'ideaText') ideaDraft.text = e.target.value; else if (e.target.id === 'ideaNew') ideaDraft.note = e.target.value; });
  document.addEventListener('change', async e => { const t = e.target;
    if (t.id === 'ideaKind'){ ideaDraft.kind = t.value; ideaDraft.text = $('ideaText').value; ideaDraft.note = $('ideaNew').value; t.blur(); renderMe(); return; }
    if (t.dataset && t.dataset.istat && ME_ID){ const st = t.value; t.blur();
      try { await editIdea(t.dataset.istat, {status: st, ...(iLive({status: st}) ? {} : {lion: false})}); } catch(err){ ideaMsg = 'That did not save. Try again.'; } renderMe(); } });

  // On the Quarter tab: the initiatives this person wants to bring to 90-day planning.
  function planIdeasHtml(em){
    const l = ideasOf(em).filter(i => iLive(i) && i.kind === 'init' && i.plan);
    return `<div class="wk"><h3 style="margin:0">Initiatives for 90-day planning (${l.length})</h3>${l.length ? l.map(i => `<div class="note">&bull; <b>${esc(i.text)}</b>${i.note ? ' - ' + esc(i.note) : ''}</div>`).join('') : '<div class="note">None flagged yet.</div>'}
      <div class="note" style="margin-top:4px">Flag initiatives in the <button class="link" type="button" data-mt="ideas">Idea log</button>.</div></div>`;
  }

  // ---------------------------------------------------------------- saving
  async function saveProg(patch){
    const cur = PROG[ME_ID] || {}, next = {...cur, ...patch};
    if (next.daily){ const cut = ymd(today0() - 120*DAY); next.daily = Object.fromEntries(Object.entries(next.daily).filter(([k]) => k >= cut)); }
    if (next.mine){ const cut = ymd(today0() - 120*DAY); next.mine = next.mine.filter(i => i.rep ? !(i.until && i.until < cut) : i.date >= cut); }
    PROG[ME_ID] = next; await DB.collection('progress').doc(ME_ID).set(next);
  }
  function curPerson(){ const locked = !EDIT && !!ME_ID; return locked ? myPerson : (V.me || ''); }

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-mt],[data-day],#dlAdd,[data-dldel],#myAdd,[data-mydel],#hrAdd,[data-hrdel]'); if (!b) return;
    if (b.dataset.mt){ V.mt = b.dataset.mt; saveV(); renderMe(); return; }
    if (b.dataset.day!==undefined){ const n = +b.dataset.day; V.day = n===0 ? '' : ymd(dayT() + n*DAY); saveV(); renderMe(); return; }
    const p = curPerson(), em = emailOf(p, !EDIT);
    if (b.id==='dlAdd' && EDIT){ const text = $('dlText').value.trim(); dlDraft.days = $('dlDays').value; dlDraft.when = $('dlWhen').value; dlDraft.for = $('dlFor').value; if (!text) return;
      const team = dlDraft.for==='everyone' || !em, docId = team ? 'everyone' : em;
      const items = ((DAILY[docId] || {}).items || []).concat({id: (team ? 'e' : 'd') + Date.now().toString(36), text, days: DAYSETS[dlDraft.days], when: dlDraft.when});
      dlDraft.text = ''; document.activeElement.blur();
      try { await DB.collection('daily').doc(docId).set({person: team ? 'Everyone' : p, items}); } catch(err){ alertSt('The checklist item did not save.'); } renderMe(); return; }
    if (b.dataset.dldel && EDIT){ const docId = b.dataset.dlteam ? 'everyone' : em; if (!docId) return;
      if (b.dataset.dlteam && b.dataset.sure!=='1'){ b.dataset.sure = '1'; b.textContent = 'Removes it for the whole team. Click again'; return; }
      const items = ((DAILY[docId] || {}).items || []).filter(i => i.id!==b.dataset.dldel);
      try { await DB.collection('daily').doc(docId).set({person: docId==='everyone' ? 'Everyone' : p, items}); } catch(err){} renderMe(); return; }
    if (b.id==='myAdd' && ME_ID){ const text = $('myText').value.trim(); if (!text) return; myDraft = ''; document.activeElement.blur();
      try { await saveProg({mine: (prog(ME_ID).mine || []).concat({id: 'm' + Date.now().toString(36), text, date: ymd(dayT())})}); } catch(err){} renderMe(); return; }
    if (b.dataset.mydel && ME_ID){ try { await saveProg({mine: (prog(ME_ID).mine || []).filter(i => i.id!==b.dataset.mydel)}); } catch(err){} renderMe(); return; }
    if (b.id==='hrAdd' && EDIT){ const d = {title: $('hrTitle').value.trim(), url: $('hrUrl').value.trim(), kind: $('hrKind').value, for: $('hrFor').value==='me' && em ? em : 'all', person: $('hrFor').value==='me' ? p : ''};
      if (!d.title || !safeUrl(d.url)){ $('hrSt').textContent = 'Add a title and a link that starts with https://'; return; }
      try { await DB.collection('hrdocs').add(d); hrDraft = {title:'', url:'', kind: d.kind, for: $('hrFor').value}; document.activeElement.blur(); renderMe(); }
      catch(err){ $('hrSt').textContent = 'That document did not save.'; } return; }
    if (b.dataset.hrdel && EDIT){ if (b.dataset.sure!=='1'){ b.dataset.sure = '1'; b.textContent = 'Remove? Click again'; return; }
      try { await DB.collection('hrdocs').doc(b.dataset.hrdel).delete(); } catch(err){} return; }
  });
  function alertSt(m){ const s = document.querySelector('#meView .status'); if (s) s.textContent = m; }
  document.addEventListener('input', e => { const id = e.target.id;
    if (id==='dlText') dlDraft.text = e.target.value; else if (id==='myText') myDraft = e.target.value;
    else if (id==='hrTitle') hrDraft.title = e.target.value; else if (id==='hrUrl') hrDraft.url = e.target.value; });
  document.addEventListener('change', async e => { const t = e.target;
    if (t.id==='hrKind') hrDraft.kind = t.value; if (t.id==='hrFor') hrDraft.for = t.value; if (t.id==='dlDays') dlDraft.days = t.value;
    if (t.id==='dlWhen') dlDraft.when = t.value; if (t.id==='dlFor') dlDraft.for = t.value;
    if (!t.dataset || !t.dataset.dtick || !ME_ID) return;
    const key = ymd(dayT()), daily = {...(prog(ME_ID).daily || {})}, day = {...(daily[key] || {})};
    if (t.checked) day[t.dataset.dtick] = true; else delete day[t.dataset.dtick];
    daily[key] = day;
    try { await saveProg({daily}); } catch(err){ t.checked = !t.checked; }
    renderMe();
  });
  // ---------------------------------------------------------------- master quarterly planning (leaders): assign goals
  let gDraft = {to:'', text:'', area:'Team', q:'', start:'', end:'', kpi:''}, gpMsg = '';
  const baseRenderAll = renderAll;
  window.renderAll = renderAll = function(){
    baseRenderAll();
    let box = $('goalPlan');
    if (!box){ box = document.createElement('div'); box.id = 'goalPlan'; $('assignBox').insertAdjacentElement('beforebegin', box); }
    if (box.contains(document.activeElement) && document.activeElement.matches('input,select')) return;
    const q = planQ(), [qa, qb] = QR[q-1], people = POS.filter(x => x);
    const qq = +(gDraft.q || q), [da, db] = QR[qq-1];
    let h = EDIT ? `<div class="editor" style="margin-top:12px"><div style="grid-column:1/-1"><h3 style="margin:0">Assign a goal</h3><span class="note">The goal shows on that person's Quarter and Week-by-week tabs and on the team Goals timeline.</span></div>
      <label>Who<select id="gpTo"><option value="">Pick a person</option>${people.map(x => `<option${x===gDraft.to?' selected':''}>${esc(x)}</option>`).join('')}</select></label>
      <label style="grid-column:span 2">Goal<input type="text" id="gpText" value="${esc(gDraft.text)}" placeholder="What they'll accomplish this quarter"></label>
      <label>Area<select id="gpArea">${Object.keys(AREA).map(a => `<option${a===gDraft.area?' selected':''}>${esc(a)}</option>`).join('')}</select></label>
      <label>Quarter<select id="gpQ">${QL.map((l,i) => `<option value="${i+1}"${i+1===qq?' selected':''}>${l}</option>`).join('')}</select></label>
      <label>Starts<input type="date" id="gpStart" value="${esc(gDraft.start || ymd(da))}"></label>
      <label>Done by<input type="date" id="gpEnd" value="${esc(gDraft.end || ymd(db))}"></label>
      <label>Number it moves (optional)<select id="gpKpi"><option value="">None</option>${((BOARD && BOARD.kpis) || []).map(k => `<option${k.label===gDraft.kpi?' selected':''}>${esc(k.label)}</option>`).join('')}</select></label>
      <div class="btns"><button class="act" type="button" id="gpGo">Assign goal</button></div></div><p class="status" id="gpSt">${esc(gpMsg)}</p>` : '';
    if (EDIT){ const logs = people.map(x => { const em = idOf(x); if (!em) return '';
        const l = ideasOf(em).filter(iLive), lion = l.filter(i => i.lion).length, plan = l.filter(i => i.kind === 'init' && i.plan).length;
        return `<div class="prow"><div class="tx"><b>${esc(x)}</b><div class="note">${l.length ? `${l.length} open${lion ? ` &middot; ${lion} for the Lion Meeting` : ''}${plan ? ` &middot; ${plan} for 90-day planning` : ''}` : 'Nothing in the log yet'}</div></div>
          <button class="link" type="button" data-ideaopen="${esc(x)}">Open log</button></div>`; }).join('');
      h += `<div class="wk"><h3>Idea logs</h3><div class="note">Everyone's log, leaders included. Only that person and leadership can see it.</div>${logs}</div>`; }
    if (EDIT){ const rows = people.map(x => { const em = idOf(x), l = ideasOf(em).filter(i => iLive(i) && i.kind === 'init' && i.plan);
        return l.length ? `<div class="prow"><div class="tx"><b>${esc(x)}</b>${l.map(i => `<div class="note">&bull; ${esc(i.text)}${i.note ? ' - ' + esc(i.note) : ''} <button class="link" type="button" data-ideagoal="${esc(i.id)}" data-ideaem="${esc(em)}" data-ideap="${esc(x)}">Make it a goal</button></div>`).join('')}</div></div>` : ''; }).join('');
      h += `<div class="wk"><h3>Initiatives brought to 90-day planning</h3>${rows || '<div class="note">No one has flagged an initiative yet. People flag them in their Idea log.</div>'}</div>`; }
    h += `<div class="wk"><h3>${QL[q-1]} goals by person</h3>${people.map(x => { const gs = pGoals(x, q);
      return `<div class="prow"><div class="tx"><b>${esc(x)}</b>${gs.length ? gs.map(g => `<div class="note">&bull; ${esc(g.text)} <span class="note">(${md(gS(g))} - ${md(gE(g) ?? gS(g))})</span>${g._c==='goals' ? (EDIT ? ` <button class="link" type="button" data-gpdel="${esc(g.id)}">Remove</button>` : '') : ' <span class="pill mute">leaders only</span>'}</div>`).join('') : '<div class="note">No goals this quarter.</div>'}</div>
        ${EDIT ? `<button class="link" type="button" data-gpfor="${esc(x)}">+ Goal</button>` : ''}</div>`; }).join('')}</div>`;
    box.innerHTML = h;
  };
  document.addEventListener('input', e => { const m = {gpText:'text', gpStart:'start', gpEnd:'end'}[e.target.id]; if (m) gDraft[m] = e.target.value; });
  document.addEventListener('change', e => { const t = e.target;
    if (t.id==='gpTo') gDraft.to = t.value; if (t.id==='gpArea') gDraft.area = t.value; if (t.id==='gpKpi') gDraft.kpi = t.value;
    if (t.id==='gpStart') gDraft.start = t.value; if (t.id==='gpEnd') gDraft.end = t.value;
    if (t.id==='gpQ'){ gDraft.q = t.value; gDraft.start = ''; gDraft.end = ''; t.blur(); renderAll(); } });
  document.addEventListener('click', async e => {
    const io = e.target.closest('[data-ideaopen]');
    if (io && EDIT){ const p = io.dataset.ideaopen; V.view = 'me'; V.me = p; V.mt = 'ideas'; if (p !== myPerson) V.leadMe = p; saveV(); renderMe(); window.scrollTo(0, 0); return; }
    const b = e.target.closest('#gpGo,[data-gpdel],[data-gpfor],[data-ideagoal]'); if (!b || !EDIT) return;
    gpMsg = ''; if (b.dataset.gpfor){ gDraft.to = b.dataset.gpfor; gDraft.idea = null; renderAll(); $('gpText').focus(); return; }
    if (b.dataset.ideagoal){ const i = ideasOf(b.dataset.ideaem).find(x => x.id === b.dataset.ideagoal); if (!i) return;
      gDraft.to = b.dataset.ideap; gDraft.text = i.text; gDraft.idea = {em: b.dataset.ideaem, id: i.id}; renderAll();
      const t = $('gpText'); if (t){ t.scrollIntoView({block: 'center'}); t.focus(); } return; }
    if (b.dataset.gpdel){ if (b.dataset.sure!=='1'){ b.dataset.sure = '1'; b.textContent = 'Remove goal? Click again'; return; }
      try { await DB.collection('goals').doc(b.dataset.gpdel).delete(); } catch(err){ $('gpSt').textContent = 'Remove did not go through.'; } return; }
    const g = {to: $('gpTo').value, text: $('gpText').value.trim(), area: $('gpArea').value, start: $('gpStart').value, end: $('gpEnd').value, kpi: $('gpKpi').value};
    if (!g.to || !g.text || !g.start){ $('gpSt').textContent = 'Pick a person, write the goal and set when it starts.'; return; }
    if (g.end && g.end < g.start){ $('gpSt').textContent = 'The done-by date is before the start date.'; return; }
    try { await DB.collection('goals').add({text: g.text, owner: g.to, area: g.area, start: g.start, end: g.end || g.start, kpi: g.kpi, status: 'Not started', progress: 0, assigned: ymd(Date.now())});
      // A goal made from someone's initiative marks that initiative "Added to growth plan" in their log.
      const fi = gDraft.idea;
      if (fi && fi.em && IDEAS[fi.em]){ try { const d = IDEAS[fi.em], now = new Date().toISOString();
        await DB.collection('ideas').doc(fi.em).set({...d, items: (d.items || []).map(i => i.id === fi.id ? {...i, status: 'plan', plan: false, upd: now} : i)}); } catch(err){} }
      gDraft = {to: g.to, text:'', area: g.area, q: gDraft.q, start:'', end:'', kpi:''}; document.activeElement.blur(); gpMsg = `Goal assigned to ${g.to}.` + (fi ? ' Their initiative is marked "Added to growth plan".' : ''); renderAll(); }
    catch(err){ $('gpSt').textContent = 'The goal did not save.'; }
  });

  document.addEventListener('keydown', e => { if (e.key!=='Enter') return;
    const m = {dlText:'dlAdd', myText:'myAdd', tkText:'tkGo'}[e.target.id]; if (m){ e.preventDefault(); $(m).click(); } });
})();
