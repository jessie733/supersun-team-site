// App navigation: one row of tabs (bottom bar on phones, sidebar on computers).
// Today | My plan | Messages | Team | Me (+ Leaders for leaders). It drives the existing views through V and renderMe().
(() => {
  const css = document.createElement('style');
  css.textContent = `
  /* ---- phone-friendly sizing (screens under 640px wide) ---- */
  @media (max-width:640px){
    /* iPhones zoom the page when a text box is under 16px. Keep them at 16px. */
    body.ssnav input:not([type=checkbox]):not([type=radio]), body.ssnav select, body.ssnav textarea{font-size:16px!important}
    /* Comfortable thumb targets */
    body.ssnav main button:not(.link):not(.oc):not(.chrow):not([data-unfile]){min-height:40px}
    body.ssnav main input:not([type=checkbox]):not([type=radio]):not([type=file]), body.ssnav main select{min-height:40px}
    body.ssnav main button.link{padding:10px 6px;margin:-10px -6px}
    body.ssnav main a.open{display:inline-block;padding:10px 8px;margin:-10px -8px}
    body.ssnav .dnav button[data-day]{font-size:24px;min-width:44px;min-height:44px;padding:0;margin:0}
    body.ssnav main input[type=checkbox]{min-width:22px;min-height:22px}
    body.ssnav .oc{min-height:36px}
    /* Forms (assign a goal, edit a goal or seat): one column so nothing runs past the card edge */
    body.ssnav main .editor{grid-template-columns:minmax(0,1fr)!important}
    body.ssnav main .editor > *{grid-column:1!important;min-width:0}
    body.ssnav main .editor label :is(input,select,textarea){width:100%;max-width:100%;box-sizing:border-box}
    /* Quarter pickers share the row evenly instead of running off the edge */
    body.ssnav .seg:has([data-pq]){display:flex;width:100%}
    body.ssnav .seg [data-pq]{flex:1;white-space:normal;line-height:1.15;padding:6px 4px;font-size:13px}
    /* Goals timeline: name on top, a full-width Jan-Dec bar under it, instead of a wide sideways grid */
    body.ssnav #gantt{min-width:0!important;grid-template-columns:minmax(0,1fr)!important}
    body.ssnav #gantt .hd:not(.l){display:none}
    body.ssnav #gantt .hd.l{position:static;border-right:0}
    body.ssnav #gantt .hd.l::after{content:' - bars run Jan to Dec';font-weight:500;color:var(--muted)}
    body.ssnav #gantt .nm{grid-column:1;position:static;border-right:0;border-bottom:0;padding-bottom:2px}
    body.ssnav #gantt .cells{grid-column:1;min-height:26px;margin:0 10px 6px;border:1px solid var(--line);border-radius:6px}
    body.ssnav #gantt .gdet{position:static;max-width:none}
    body.ssnav #gantt + *, body.ssnav .scroll:has(> #gantt){overflow-x:visible}
  }
  body.ssnav .viewbar .seg, body.ssnav .ss-who, body.ssnav #ntBar, body.ssnav #chatPill{display:none!important}
  body.ssnav .viewbar{margin:0}
  body.ssnav main.wrap > h1{font-size:20px;margin:0}
  #ssTabs{position:fixed;z-index:60;background:var(--panel);display:flex}
  #ssTabs button{font:inherit;border:0;background:transparent;color:var(--muted);cursor:pointer;display:flex;align-items:center;position:relative}
  #ssTabs button svg{width:24px;height:24px;flex:none}
  #ssTabs button[aria-current="page"]{color:var(--navy);font-weight:700}
  #ssTabs .bdg{position:absolute;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#d93025;color:#fff;font-size:11px;font-weight:700;line-height:18px;text-align:center}
  #ssTabs .brand{display:none}
  #ssWho{display:inline-flex;align-items:center;gap:8px;margin-left:auto;font-size:15px;font-weight:600;color:var(--ink)}
  .ssav{width:30px;height:30px;border-radius:50%;background:var(--navy);color:var(--panel);display:inline-flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;flex:none}
  body.ssnav main.wrap > h1{display:flex;align-items:center;gap:8px}
  #ssTabs .whoami{display:none}
  .ssref{font:inherit;display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--panel);color:var(--navy);border-radius:99px;cursor:pointer;font-size:13px;font-weight:600;padding:0 12px;min-height:36px}
  .ssref svg{width:18px;height:18px;flex:none}
  .ssref.spin svg{animation:ssspin .7s linear infinite}
  @keyframes ssspin{to{transform:rotate(360deg)}}
  #ssTabs .ssref{display:none}
  #ssRefTop{width:40px;height:40px;padding:0;justify-content:center;flex:none}
  #ssRefTop span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
  @media (max-width:899px){
    body.ssnav{padding-bottom:calc(70px + env(safe-area-inset-bottom,0px))}
    #ssTabs{left:0;right:0;bottom:0;border-top:1px solid var(--line);padding:4px 2px calc(4px + env(safe-area-inset-bottom,0px));justify-content:space-around;box-shadow:0 -2px 10px rgba(0,0,0,.06)}
    #ssTabs button{flex:1;flex-direction:column;gap:2px;font-size:11px;padding:6px 0;min-height:52px;justify-content:center}
    #ssTabs .bdg{top:2px;left:calc(50% + 6px)}
  }
  @media (min-width:900px){
    body.ssnav main.wrap{margin-left:230px;max-width:1200px}
    #ssTabs{top:0;bottom:0;left:0;width:210px;flex-direction:column;gap:4px;border-right:1px solid var(--line);padding:18px 10px}
    #ssTabs .brand{display:flex;align-items:center;gap:8px;font-weight:800;font-size:18px;color:var(--ink);padding:4px 10px 18px}
    #ssTabs .brand svg{width:14px;height:22px}
    #ssTabs .whoami{display:flex;align-items:center;gap:10px;padding:0 10px 16px;font-weight:600;color:var(--ink);border-bottom:1px solid var(--line);margin-bottom:8px}
    #ssTabs button{gap:12px;font-size:15px;padding:10px 12px;border-radius:10px;text-align:left}
    #ssTabs button:hover{background:var(--bg)}
    #ssTabs button[aria-current="page"]{background:var(--bg)}
    #ssTabs .bdg{position:static;margin-left:auto}
    #ssTabs .ssref{display:flex;margin-top:auto;border-radius:10px;justify-content:flex-start;gap:12px;font-size:15px;padding:10px 12px;color:var(--muted)}
    #ssTabs .ssref:hover{background:var(--bg);color:var(--navy)}
    body.ssnav main.wrap > h1{display:none}
  }
  #ssSub{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 4px}
  #ssSub .seg button{font-size:14px;padding:8px 14px;white-space:nowrap}
  main.wrap .note, main.wrap .tx, main.wrap td, main.wrap li, main.wrap p, main.wrap b{overflow-wrap:anywhere}
  main.wrap .prow .tx{min-width:0}
  #ssPeople{position:relative;display:flex;gap:10px;margin:10px 0 6px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}
  #ssPeople button{font:inherit;flex:0 0 auto;display:flex;align-items:center;gap:10px;min-width:150px;text-align:left;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 14px;color:var(--ink);cursor:pointer}
  #ssPeople button[aria-pressed="true"]{border-color:var(--navy);box-shadow:inset 0 0 0 1px var(--navy);background:color-mix(in srgb,var(--navy) 6%,var(--panel))}
  #ssPeople .ssav{width:34px;height:34px;font-size:15px;flex:0 0 auto}
  #ssAs{margin:10px 0 0}
  #ssAs .ashd{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 8px}
  #ssAs .ashd > b{font-size:15px} #ssAs .ashd .seg{margin-left:auto}
  #ssAs .ashd .seg button{font-size:13px;padding:7px 12px;white-space:nowrap}
  #ssAs .asbar{display:flex;background:var(--panel);border:1px solid var(--line);border-radius:12px;overflow:hidden}
  #ssAs .asbar button{position:relative;flex:1 1 0;min-width:0;font:inherit;font-size:12px;display:flex;flex-direction:column;align-items:center;gap:3px;border:0;border-bottom:3px solid transparent;background:transparent;color:var(--muted);padding:8px 2px 6px;cursor:pointer}
  #ssAs .asbar svg{width:22px;height:22px}
  #ssAs .asbar button[aria-pressed="true"]{color:var(--navy);font-weight:700;border-bottom-color:var(--sun)}
  #ssAs .asbar button.off{opacity:.45}
  #ssAs .asbar .bdg{position:absolute;top:3px;left:calc(50% + 5px);background:#c62828;color:#fff;border-radius:999px;font-size:11px;font-weight:700;min-width:17px;line-height:17px;text-align:center;padding:0 3px}
  #ssAs h2{margin:16px 0 4px} #ssAs .assub{margin:12px 0 4px}
  #ssAs .assub button{font-size:14px;padding:8px 14px;white-space:nowrap}
  #meView.asperson :is(input,select,textarea):disabled{opacity:1;color:var(--ink)}
  #ssPeople b{display:block;font-size:15px}
  #ssPeople button.open{border-style:dashed;background:transparent}
  #ssPeople button.open .ssav{opacity:.5}
  #ssPeople small{display:block;font-size:12px;color:var(--muted);max-width:170px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  body.ssnav #meView .seg button{white-space:nowrap}
  @media (max-width:899px){body.ssnav #meView .seg button{font-size:12px;padding:6px 8px}}
  #ssTitle{font-size:22px;margin:14px 0 2px}
  #ssMe{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:16px 18px;margin:12px 0}
  #ssMe h3{margin:0 0 6px}
  #ssMe .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}
  `;
  document.head.appendChild(css);
  document.body.classList.add('ssnav');

  const ic = {
    today: '<path d="M4 12.5l5 5L20 6.5"/>',
    plan: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    ideas: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    msgs: '<path d="M4 5h16v11H9l-5 4z"/>',
    team: '<circle cx="9" cy="9" r="3"/><circle cx="17" cy="10" r="2.5"/><path d="M3.5 19c.6-3 2.9-5 5.5-5s4.9 2 5.5 5M14.5 15.2c.8-.7 1.6-1 2.5-1 2 0 3.5 1.6 4 4"/>',
    me: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-6 7-6s6.2 2.4 7 6"/>',
    lead: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>'
  };
  const svg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic[k]}</svg>`;
  const TABS = [['today','Today'],['plan','My plan'],['ideas','Idea log'],['msgs','Messages'],['team','Team'],['me','Me'],['lead','Leaders']];
  const SUBS = {
    plan: [['week','Week by week'],['quarter','Quarter view']],
    team: [['score','Scoreboard'],['goals','Goals'],['org','Org chart']],
    lead: [['person','People'],['cash','Cash plan']]
  };
  const TITLES = {today:'', plan:'My plan', ideas:'Idea log', msgs:'Messages', team:'Team', me:'', lead:'Leaders'};

  const nav = document.createElement('nav'); nav.id = 'ssTabs'; nav.setAttribute('aria-label', 'Main');
  document.body.appendChild(nav);
  const sub = document.createElement('div'); sub.id = 'ssSub';
  const ppl = document.createElement('div'); ppl.id = 'ssPeople'; ppl.setAttribute('role', 'group'); ppl.setAttribute('aria-label', 'Pick a person');
  const title = document.createElement('h2'); title.id = 'ssTitle';
  const bar = document.querySelector('.viewbar'); bar.before(title); bar.after(sub); sub.after(ppl);
  const asEl = document.createElement('div'); asEl.id = 'ssAs'; asEl.hidden = true; ppl.after(asEl);
  const mwl = document.querySelector('#meWrap label'); if (mwl) mwl.textContent = 'Show plan for';
  const h1 = document.querySelector('main.wrap > h1'); if (h1 && h1.lastChild) h1.lastChild.textContent = 'Supersun Team';

  const own = () => !V.me || V.me === myPerson;
  // Who a leader can open under Leaders -> People. Today Jessie and Gabe see everyone; later this narrows to
  // the people under each leader on the org chart.
  const hired = p => (typeof MEMBERS !== 'undefined' ? MEMBERS : []).some(m => m.person === p && m.active);
  const leadPeople = () => { const ps = POS.filter(x => x && x !== myPerson); return ps.filter(hired).concat(ps.filter(p => !hired(p))); };
  const roleOf = p => { const s = (typeof SEATS !== 'undefined' ? SEATS : []).find(x => ['now', 'y27'].some(k => x[k] && x[k].exists && (x[k].holders || []).some(h => h.name === p)));
    return s ? s.title : ''; };
  ppl.addEventListener('click', e => { const b = e.target.closest('[data-lpick]'); if (!b) return;
    V.view = 'me'; V.me = V.leadMe = b.dataset.lpick; if (!['today','week','quarter','ideas','hr'].includes(V.mt)) V.mt = 'today'; saveV(); renderMe(); });
  // ---- Leaders -> People: the person's own app. Same tabs, wording and order as on their phone, view only.
  // "Leader tools" swaps in the leader's version of the same page (add and remove items, tick tasks, edit Lion notes, documents).
  const mailOf = p => (typeof idOf === 'function' && idOf(p)) || '';
  const isLead = p => (typeof MEMBERS !== 'undefined' ? MEMBERS : []).some(m => m.person === p && m.active && m.role === 'leader');
  const asPerson = p => EDIT && !COACH && !V.leadEdit && !!p && p !== myPerson;
  const planBase = renderPlan;
  window.renderPlan = renderPlan = function(p, locked){
    const mv = $('meView'), as = asPerson(p);
    mv.classList.toggle('asperson', as);
    if (!as) return planBase(p, locked);
    // Draw the page with that person's identity, then switch straight back. Nothing saves while it's swapped (drawing only).
    const real = [EDIT, SEE, ME_ID, myPerson], lead = isLead(p);
    try { EDIT = SEE = lead; ME_ID = mailOf(p); myPerson = p; planBase(p, !lead);
      if (V.mt === 'hr' && !$('ssMe')) mv.insertAdjacentHTML('afterbegin', meCard()); }
    finally { [EDIT, SEE, ME_ID, myPerson] = real; }
    mv.querySelectorAll('input:not([type=checkbox]):not([type=radio]),select,textarea').forEach(x => { x.disabled = true; });
  };
  function say(m){ let t = $('ntToast'); if (!t){ t = document.createElement('div'); t.id = 'ntToast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = m; t.hidden = false; clearTimeout(say.tm); say.tm = setTimeout(() => { t.hidden = true; }, 4000); }
  // In the person's view only looking around works. Anything that would save is stopped before it reaches the app.
  const LOOK = 'a[href],summary,[data-mt],[data-day],[data-pq],[data-qrev],[data-lwk],[data-lwkgo],[data-sentwk],[data-opendoc],[data-posdoc],[data-pol],[data-mycareer]';
  ['click', 'change', 'input'].forEach(ev => window.addEventListener(ev, e => {
    const t = e.target; if (!t || !t.closest || !t.closest('#meView.asperson')) return;
    if (t.closest(LOOK) || !t.closest('button,input,select,textarea,label')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (ev === 'click') say(`This is ${V.me}'s view, so nothing changes here. Use Leader tools to make a change.`);
  }, true));
  const asTab = () => { const m = V.mt || 'today'; return m === 'hr' ? 'me' : m === 'ideas' ? 'ideas' : m === 'today' ? 'today' : 'plan'; };
  function drawAs(p){
    const t = asTab(), em = mailOf(p), seen = ((PROG[em] || {}).seen) || {}, first = String(p).split(' ')[0];
    const n = em ? TASKS.filter(x => x.owner === p && x.by && x.by !== em && !x.done && !isDone({...x, _c: 'tasks'}) && !seen[x.id]).length : 0;
    const tabs = TABS.filter(([k]) => COACH ? ['today', 'plan'].includes(k) : (k !== 'lead' || isLead(p)));
    const hr = new Date().getHours(), hi = (hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening') + ', ' + p;
    const head = t === 'today' ? hi : t === 'me' ? '' : TITLES[t];
    asEl.innerHTML = `<div class="ashd"><b>${esc(p)}'s app</b><span class="note">${V.leadEdit ? 'with your leader tools' : 'what ' + esc(hired(p) ? first : 'this person') + ' sees, view only'}</span>
        ${COACH ? '' : `<div class="seg" role="group" aria-label="How to view it"><button type="button" data-asedit="" aria-pressed="${!V.leadEdit}">Their view</button><button type="button" data-asedit="1" aria-pressed="${!!V.leadEdit}">Leader tools</button></div>`}</div>
      <div class="asbar" role="group" aria-label="${esc(p)}'s tabs">${tabs.map(([k, l]) => `<button type="button" data-astab="${k}"${['msgs', 'team', 'lead'].includes(k) ? ' class="off"' : ''} aria-pressed="${k === t}">${svg(k)}<span>${l}</span>${k === 'today' && n ? `<span class="bdg" aria-label="${n} new">${n > 9 ? '9+' : n}</span>` : ''}</button>`).join('')}</div>
      ${head ? `<h2>${esc(head)}</h2>` : ''}
      ${t === 'plan' ? `<div class="seg assub" role="group" aria-label="My plan">${SUBS.plan.map(([k, l]) => `<button type="button" data-assub="${k}" aria-pressed="${k === (V.mt === 'quarter' ? 'quarter' : 'week')}">${l}</button>`).join('')}</div>` : ''}`;
  }
  asEl.addEventListener('click', e => {
    const ed = e.target.closest('[data-asedit]'), tb = e.target.closest('[data-astab]'), sb = e.target.closest('[data-assub]');
    if (ed) V.leadEdit = !!ed.dataset.asedit;
    else if (sb) V.mt = sb.dataset.assub;
    else if (tb){ const k = tb.dataset.astab;
      if (k === 'msgs') return say(`${V.me}'s messages are private, so they don't show here.`);
      if (k === 'team') return say('Team is the same page for everyone. Open your own Team tab to see it.');
      if (k === 'lead') return say(`${V.me} is a leader and sees the same Leaders page you do.`);
      V.mt = {today: 'today', plan: V.mt === 'quarter' ? 'quarter' : 'week', ideas: 'ideas', me: 'hr'}[k]; if (k === 'today') V.day = ''; }
    else return;
    saveV(); renderMe(); });
  function curTab(){
    const v = V.view || 'me';
    if (v === 'chat') return 'msgs';
    if (v === 'team' || v === 'goals' || v === 'org') return 'team';
    if (v === 'all' || v === 'cash' || v === 'lion') return SEE ? 'lead' : 'today';
    if (SEE && !own()) return 'lead';
    if (COACH) return v === 'me' && V.mt === 'hr' ? 'me' : 'lead';
    const m = V.mt || 'today';
    return m === 'hr' ? 'me' : m === 'ideas' ? 'ideas' : (m === 'week' || m === 'quarter' || m === 'lion') ? 'plan' : 'today';
  }
  function curSub(t){
    if (t === 'plan') return V.mt === 'quarter' ? 'quarter' : 'week';
    if (t === 'team') return V.view === 'goals' ? 'goals' : V.view === 'org' ? 'org' : 'score';
    if (t === 'lead') return V.view === 'cash' ? 'cash' : 'person';
    return '';
  }
  function go(t, s){
    if (t === 'today'){ V.view = 'me'; V.me = myPerson; V.mt = 'today'; V.day = ''; }
    else if (t === 'plan'){ V.view = 'me'; V.me = myPerson; V.mt = s || (V.mt === 'quarter' ? V.mt : 'week'); }
    else if (t === 'ideas'){ V.view = 'me'; V.me = myPerson; V.mt = 'ideas'; }
    else if (t === 'msgs') V.view = 'chat';
    else if (t === 'team'){ V.view = {score:'team', goals:'goals', org:'org'}[s || 'score']; if (V.view === 'org') selSeat = null; }
    else if (t === 'me'){ V.view = 'me'; V.me = myPerson; V.mt = 'hr'; }
    else if (t === 'lead'){ s = s || 'person';
      if (s === 'person'){ const others = leadPeople(); V.view = 'me'; V.me = (V.leadMe && others.includes(V.leadMe)) ? V.leadMe : (others[0] || ''); if (!['today','week','quarter','ideas','hr'].includes(V.mt)) V.mt = 'today'; }
      else V.view = s; }
    saveV(); renderMe(); window.scrollTo(0, 0);
  }

  // Refresh: reloads the app on the same page, with the newest version and data (an installed app has no reload button).
  const REF = `<button type="button" class="ssref" data-ssref aria-label="Refresh the app"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg><span>Refresh</span></button>`;
  document.addEventListener('click', async e => { const b = e.target.closest('[data-ssref]'); if (!b) return;
    document.querySelectorAll('[data-ssref]').forEach(x => { x.classList.add('spin'); x.disabled = true; });
    try { saveV(); } catch(err){}
    try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) await Promise.race([reg.update(), new Promise(r => setTimeout(r, 1500))]); } catch(err){}
    location.reload(); });
  function drawTabs(){
    const t = curTab(), b = window.ssBadges || {};
    const n = {today: (b.tasks || 0) + (b.reports || 0), msgs: b.chat || 0};
    nav.innerHTML = `<div class="brand"><svg viewBox="0 0 14 22" aria-hidden="true"><path d="M8 0 0 13h5l-2 9 11-14H8z" fill="var(--sun)"/></svg>Supersun</div>` + (myPerson ? `<div class="whoami"><span class="ssav" aria-hidden="true">${esc(myPerson[0])}</span><span>${esc(myPerson)}</span></div>` : '') +
      TABS.filter(([k]) => COACH ? ['team','lead','me'].includes(k) : (k !== 'lead' || EDIT)).map(([k, l]) => `<button type="button" data-tab="${k}"${k === t ? ' aria-current="page"' : ''}>${svg(k)}<span>${l}</span>${n[k] ? `<span class="bdg" aria-label="${n[k]} new">${n[k] > 9 ? '9+' : n[k]}</span>` : ''}</button>`).join('') + REF;
  }
  nav.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
  sub.addEventListener('click', e => { const b = e.target.closest('[data-sub]'); if (b) go(curTab(), b.dataset.sub); });
  document.addEventListener('ss:badges', drawTabs);
  // The number on the home-screen icon: new tasks plus unread messages.
  document.addEventListener('ss:badges', () => { const b = window.ssBadges || {}, n = (b.tasks || 0) + (b.reports || 0) + (b.chat || 0);
    try { if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch(e){}
    try { const c = navigator.serviceWorker && navigator.serviceWorker.controller; if (c) c.postMessage({ssBadge: n}); } catch(e){} });

  function meCard(){
    const mine = SEATS.filter(s => s.y27 && s.y27.exists && (s.y27.holders || []).some(h => h.name === myPerson));
    const T = id => (SEATS.find(s => s.id === id) || {}).title || id;
    const nexts = [...new Set(mine.flatMap(s => NEXT[s.id] || []))];
    const perm = 'Notification' in window ? Notification.permission : 'none';
    const alerts = perm === 'granted' ? 'Alerts are on for this device.' : perm === 'denied' ? 'Alerts are blocked for this app in your phone or browser settings.' : perm === 'default' ? '<button class="act" type="button" id="ntAsk">Turn on alerts on this device</button>' : '';
    return `<div id="ssMe"><h3>${esc(myPerson || 'Me')}</h3>
      <div class="note">${COACH ? 'Business coach: you can see the Team and Leaders pages. Nothing you click changes the plan.' : mine.length ? 'Your role: <b>' + mine.map(s => esc(s.title)).join(' and ') + '</b>' : 'Your role is not on the org chart yet.'}</div>
      ${nexts.length ? `<div class="note" style="margin-top:4px">Next step: <b>${nexts.map(id => esc(T(id))).join(' or ')}</b></div>` : ''}
      <div class="row">${mine.length ? `<button class="ghost" type="button" data-mycareer="${esc((nexts[0] || mine[0].id))}">See what the next step takes</button>` : ''}
        <button class="ghost" type="button" id="ssSignOut">Sign out</button></div>
      ${alerts && !COACH ? `<div class="row note">${alerts}</div>` : ''}</div>`;
  }
  document.addEventListener('click', async e => {
    const c = e.target.closest('[data-mycareer]');
    if (c){ V.view = 'org'; saveV(); selSeat = c.dataset.mycareer; renderMe(); window.scrollTo(0, 0); return; }
    if (e.target.closest('#ssSignOut')){ try { if (window.ssPushForget) await window.ssPushForget(); } catch(err){} try { await SS.client.auth.signOut(); } catch(err){} location.reload(); }
  });
  document.addEventListener('change', e => { if (e.target.id === 'meSel' && EDIT){ V.leadMe = e.target.value; saveV(); } });

  const baseRenderMe = renderMe;
  renderMe = function(){
    if (!V.view || (!SEE && (V.view === 'all' || V.view === 'cash' || V.view === 'lion'))) V.view = 'me';
    // The old Leaders -> Lion Meeting page now lives inside each person (People -> their Lion Meetings tab).
    if (V.view === 'all' && SEE){ const ps = leadPeople(); V.view = 'me'; V.me = V.leadMe = (V.leadMe && ps.includes(V.leadMe)) ? V.leadMe : (ps[0] || ''); if (!['today','week','quarter','ideas','hr'].includes(V.mt)) V.mt = 'today'; }
    if (V.view === 'lion'){ const ps = leadPeople(); V.view = 'me'; V.me = V.leadMe = (V.lionP && ps.includes(V.lionP)) ? V.lionP : (V.leadMe && ps.includes(V.leadMe)) ? V.leadMe : (ps[0] || ''); V.mt = 'lion'; }
    if (COACH && V.view === 'me' && V.mt !== 'hr' && (!V.me || V.me === myPerson)){ const ps = leadPeople(); V.me = V.leadMe = (V.leadMe && ps.includes(V.leadMe)) ? V.leadMe : (ps[0] || ''); V.mt = 'today'; }
    if (V.view === 'me' && !V.mt) V.mt = 'today';
    if (EDIT && V.view === 'me' && !V.me && myPerson) V.me = myPerson;
    const lv = $('lionView'), isL = V.view === 'lion' && SEE;
    if (lv) lv.hidden = !isL;
    let r;
    if (isL){ ['meWrap','teamView','goalsView','meView','orgView','cashView','allView','chatView'].forEach(id => { const x = $(id); if (x) x.hidden = true; }); if (window.renderLion) window.renderLion(lv); }
    else r = baseRenderMe();
    const t = curTab(), s = curSub(t);
    const hr = new Date().getHours(), hi = (hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening') + (myPerson ? ', ' + myPerson : '');
    const tt = t === 'today' ? hi : t === 'me' ? '' : TITLES[t];
    title.textContent = tt || ''; title.hidden = !tt;
    const who = $('ssWho'); if (h1){ if (!who && myPerson) h1.insertAdjacentHTML('beforeend', `<span id="ssWho"><span class="ssav" aria-hidden="true">${esc(myPerson[0])}</span>${esc(myPerson)}</span>`);
      if (!$('ssRefTop')) h1.insertAdjacentHTML('beforeend', REF.replace('class="ssref"', 'class="ssref" id="ssRefTop"')); }
    const subs = SUBS[t];
    sub.innerHTML = subs ? `<div class="seg" role="group" aria-label="${esc(TITLES[t] || 'Section')}">${subs.map(([k, l]) => `<button type="button" data-sub="${k}" aria-pressed="${k === s}">${l}</button>`).join('')}</div>` : '';
    sub.hidden = !subs;
    $('meWrap').hidden = true;
    const showPpl = t === 'lead' && s === 'person'; ppl.hidden = !showPpl;
    if (showPpl){ ppl.innerHTML = leadPeople().map(p => `<button type="button" class="${hired(p) ? '' : 'open'}" data-lpick="${esc(p)}" aria-pressed="${p === V.me}"><span class="ssav" aria-hidden="true">${esc(p[0])}</span><span><b>${esc(p)}</b><small>${esc(hired(p) ? roleOf(p) : 'Open role')}</small></span></button>`).join('');
      const on = ppl.querySelector('[aria-pressed="true"]'); if (on && (on.offsetLeft < ppl.scrollLeft || on.offsetLeft + on.offsetWidth > ppl.scrollLeft + ppl.clientWidth)) ppl.scrollLeft = on.offsetLeft - 8; }
    asEl.hidden = !(showPpl && V.view === 'me' && V.me);
    if (!asEl.hidden){ drawAs(V.me); $('meView').querySelectorAll(':scope > .mtabs, :scope > .planhd > h2').forEach(x => { x.hidden = true; }); }
    if (V.view !== 'me') $('meView').classList.remove('asperson');
    const vm = document.querySelector('.vm'); if (vm) vm.style.display = (t === 'team' && s === 'score') ? '' : 'none';
    const up = $('updated'); if (up) up.hidden = !(t === 'team' && s === 'score');
    if (V.view === 'me' && t !== 'lead'){
      const mv = $('meView');
      mv.querySelectorAll(':scope > .mtabs, :scope > .planhd > h2').forEach(x => { x.hidden = true; });
      if (t === 'me' && COACH) mv.innerHTML = '';   // a coach has no plan or HR files: just the card with Sign out
      if (t === 'me' && !$('ssMe')) mv.insertAdjacentHTML('afterbegin', meCard());
    }
    drawTabs();
    return r;
  };

  // Org chart on phones: a tapped role opens as its own screen with a back button (and the phone's back gesture).
  const seatCss = document.createElement('style');
  seatCss.textContent = `
  @media (max-width:899px){
    #orgView.seatpage > :not(.seatd):not(.editor):not(#seatBar){display:none}
    body.ssseat #ssSub, body.ssseat #ssTitle, body.ssseat #updated{display:none}
    #orgView.seatpage .seatd{display:block;margin-top:8px}
    #orgView.seatpage .seatd > div{margin-top:14px}
    #orgView.seatpage .seatd h3{font-size:22px}
  }
  #seatBar{display:none}
  /* Desktop: the seat opens in a panel on the right, next to the chart. */
  @media (min-width:900px){
    #orgView.seatside{padding-right:min(560px,44vw)}
    #orgView.seatside > .seatd, #orgView.seatside > .editor{position:fixed;top:0;right:0;bottom:0;width:min(540px,42vw);margin:0;z-index:40;overflow:auto;
      display:block;border-radius:0;border:0;border-left:3px solid var(--sun);box-shadow:-8px 0 24px rgba(0,0,0,.18);padding:18px 22px 40px;background:var(--panel)}
    #orgView.seatside > .seatd > div{margin-top:14px}
    #orgView.seatside > .seatd h3{font-size:22px;padding-right:40px}
    #seatX{position:fixed;top:12px;right:16px;z-index:41;font:inherit;font-size:22px;line-height:1;border:1px solid var(--line);background:var(--panel);color:var(--navy);border-radius:8px;width:36px;height:36px;cursor:pointer}
  }
  @media (max-width:899px){ #orgView.seatpage #seatBar{display:block;position:sticky;top:0;z-index:5;background:var(--bg);padding:10px 0 6px}
    #seatBar button{font:inherit;font-weight:700;font-size:16px;border:0;background:transparent;color:var(--navy);padding:8px 4px;cursor:pointer} }`;
  document.head.appendChild(seatCss);
  const phone = () => matchMedia('(max-width:899px)').matches;
  let shownSeat = null, fromPop = false, chartY = 0;

  // Back (the button or a swipe) steps through the sections someone opened, instead of leaving the app.
  // Every section change adds one step. A step holds only which page it was, never what was on it.
  // An open conversation or org chart role is its own step on top (chat.js and renderOrg below).
  const page = () => { const t = curTab(); return {t, s: curSub(t), view: V.view, mt: V.mt, me: t === 'lead' ? V.me : ''}; };
  const pageKey = p => p ? [p.t, p.s, p.t === 'lead' ? p.me + '/' + (p.view === 'me' ? p.mt : '') : ''].join('|') : '';
  window.ssStep = extra => ({...(extra || {}), ssPage: page()});
  let started = false, popping = false;
  function trackPage(){
    if (!loginsReady || popping) return;
    const st = history.state, now = page();
    if (!started){ started = true; if (!(st && pageKey(st.ssPage) === pageKey(now))) history.replaceState({ssPage: now}, ''); return; }
    if (st && pageKey(st.ssPage) === pageKey(now)) return;
    // Leaving an open conversation or role by tapping a tab: that step is replaced, so Back goes to the list or chart.
    if (st && (st.ssChat || st.ssSeat)) history.replaceState({ssPage: now}, ''); else history.pushState({ssPage: now}, '');
  }
  window.addEventListener('popstate', e => {
    const p = e.state && e.state.ssPage; if (!p || !loginsReady) return;
    if (pageKey(p) === pageKey(page())) return;
    popping = true;
    try {
      V.view = p.view; V.mt = p.mt; V.me = p.t === 'lead' ? p.me : myPerson; if (p.t === 'today') V.day = '';
      if (p.view === 'org'){ selSeat = e.state.ssSeat || null; editSeat = false; fromPop = true; }
      if (p.view === 'chat' && window.ssChatHome) window.ssChatHome();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      saveV(); renderMe();
    } finally { popping = false; fromPop = false; }
  });
  const baseOrg = renderOrg;
  renderOrg = function(){
    const before = shownSeat;
    if (selSeat && !before) chartY = window.scrollY;
    baseOrg();
    const ov = $('orgView'), page = !!(phone() && selSeat && ov.querySelector('.seatd, .editor'));
    ov.classList.toggle('seatpage', page); document.body.classList.toggle('ssseat', page && !ov.hidden);
    const side = !phone() && !!selSeat && !!ov.querySelector('.seatd, .editor');
    ov.classList.toggle('seatside', side);
    if (side) ov.insertAdjacentHTML('beforeend', '<button type="button" id="seatX" aria-label="Close">&times;</button>');
    if (page) ov.insertAdjacentHTML('afterbegin', '<div id="seatBar"><button type="button" id="seatBack">&larr; Org chart</button></div>');
    if (page && selSeat !== before){ if (!fromPop) history.pushState(ssStep({ssSeat: selSeat}), ''); window.scrollTo(0, 0); }
    if (!selSeat && before && phone()){ const el = ov.querySelector(`[data-seat="${CSS.escape(before)}"]`); setTimeout(() => { if (chartY) window.scrollTo(0, chartY); else if (el) el.scrollIntoView({block:'center'}); }, 0); }
    shownSeat = selSeat; fromPop = false;
  };
  document.addEventListener('click', e => { if (e.target.closest('#seatX')){ selSeat = null; editSeat = false; renderOrg(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && V.view === 'org' && selSeat && !phone()){ selSeat = null; editSeat = false; renderOrg(); } });
  document.addEventListener('click', e => { if (e.target.closest('#seatBack')){ if (history.state && history.state.ssSeat) history.back(); else { selSeat = null; editSeat = false; renderOrg(); } } });
  window.addEventListener('popstate', e => {
    if (V.view !== 'org') return;
    const id = (e.state && e.state.ssSeat) || null;
    if (id === selSeat) return;
    fromPop = true; selSeat = id; editSeat = false; renderOrg();
  });
  const baseRM2 = renderMe;
  renderMe = function(){ const r = baseRM2(); if (V.view !== 'org') document.body.classList.remove('ssseat'); trackPage(); return r; };

  // Phones keep the app open in the background for days. When it comes back to the front, check whether
  // a newer version was published and, if so, reload (unless the person is in the middle of typing).
  (() => {
    // index.html names the exact version of every script, so it changes whenever anything does.
    const stamp = () => fetch('index.html', {method: 'HEAD', cache: 'no-cache'})
      .then(r => r.ok ? r.headers.get('etag') || r.headers.get('last-modified') || '' : '').catch(() => '');
    let first = '', hiddenAt = 0;
    stamp().then(s => { first = s; });
    document.addEventListener('visibilitychange', async () => {
      if (document.hidden){ hiddenAt = Date.now(); return; }
      if (!first || Date.now() - hiddenAt < 60000) return;
      const now = await stamp(), a = document.activeElement;
      const typing = a && a.matches && a.matches('input,textarea') && a.value;
      if (now && now !== first && !typing && !(window.ssUnsent && ssUnsent()) && !(window.ssUnsentReport && ssUnsentReport())) location.reload();
    });
    // A computer that shows the app all day never "comes back", so look every half hour too. Reload only if nobody has
    // touched it for 10 minutes and nothing is half-typed, half-changed, open or playing.
    const quiet = () => (window.ssIdleFor ? ssIdleFor() : 0) > 600000 && !(window.ssUnsent && ssUnsent()) && !(window.ssUnsentReport && ssUnsentReport())
      && !document.querySelector('dialog[open]') && ![...document.querySelectorAll('video')].some(v => !v.paused)
      && ![...document.querySelectorAll('textarea,input:not([type=checkbox]):not([type=radio]):not([type=hidden])')].some(i => i.offsetParent && i.value !== i.defaultValue);
    window.ssUpdateCheck = async () => { if (!first){ first = await stamp(); return false; } if (!quiet()) return false; const now = await stamp(); if (!now || now === first || !quiet()) return false; location.reload(); return true; };
    setInterval(() => { if (!document.hidden) ssUpdateCheck(); }, 1800000);
  })();

  // Everyone lands on Today when the app opens. If sign-in already finished, init() has set the page (or put back the one from before a refresh).
  if (!loginsReady){ V.view = 'me'; V.mt = 'today'; V.day = ''; V.me = ''; }
  V.leadEdit = false;
  renderMe();
  // Opened from an alert: ?go=msgs or ?go=today (a fresh start), or a message from the background worker (app already open).
  const go0 = new URLSearchParams(location.search).get('go');
  if (go0){ history.replaceState(null, '', location.pathname);
    if (go0 === 'msgs') (async () => { await claude.use('db'); for (let i = 0; i < 60 && !loginsReady; i++) await new Promise(r => setTimeout(r, 100)); setTimeout(() => go('msgs'), 50); })(); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => {
    const g = e.data && e.data.ssGo; if (g === 'msgs' || g === 'today') go(g); });
})();
