// Homework: a task can carry questions (task.ask = ['question', ...]). The person answers right on the task and
// presses Submit: the answers save to their own progress doc (progress/<email>.answers[<task id>]) and the task is
// checked off. Leaders read them in that week's Lion Meeting (lion.js: ssHomeworkHtml).
(() => {
  const css = document.createElement('style');
  css.textContent = `
  .hw{margin-top:8px;padding:10px 12px;border-left:3px solid var(--sun);background:var(--bg);border-radius:0 8px 8px 0}
  .hw label{display:block;font-weight:600;font-size:14px;margin:0 0 10px}
  .hw textarea{display:block;width:100%;box-sizing:border-box;min-height:72px;margin-top:4px;font:inherit;font-weight:400;font-size:16px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--card,#fff);color:var(--ink);resize:vertical}
  .hw .hwq{font-weight:600;font-size:14px;margin:0 0 2px} .hw .hwa{white-space:pre-wrap;overflow-wrap:anywhere;font-size:15px;margin:0 0 10px}
  .hw .hwft{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center} .hw .hwst{font-size:13px} .hw .hwst.bad{color:var(--bad);font-weight:700}
  .hwcard{padding:12px 0;border-bottom:1px solid var(--line)} .hwcard:last-child{border-bottom:0} .hwcard .hw{margin-top:6px}
  .linkrow{display:flex;flex-wrap:wrap;gap:6px} .linkrow .opendoc{white-space:normal;text-align:left;max-width:100%;box-sizing:border-box}`;
  document.head.appendChild(css);

  const LS = 'ssHwDraft', editing = new Set(), msg = {};
  let drafts = {}; try { drafts = JSON.parse(localStorage.getItem(LS)) || {}; } catch(e){}
  const keep = () => { try { localStorage.setItem(LS, JSON.stringify(drafts)); } catch(e){} };
  const answers = em => ((em && PROG[em]) || {}).answers || {};
  const ansOf = (em, t) => answers(em)[t.id];
  const when = at => { try { return new Date(at).toLocaleString('en-US', {weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'}); } catch(e){ return ''; } };
  const shown = a => (a.qa || []).map(([q, v]) => `<p class="hwq">${esc(q)}</p><p class="hwa">${esc(v)}</p>`).join('');

  function box(t){
    const own = !!myPerson && t.owner === myPerson, a = ansOf(own ? ME_ID : idOf(t.owner), t);
    if (!own) return `<div class="note" style="margin-top:4px">${a ? '&#10003; Answers submitted ' + esc(when(a.at)) : 'Written answers: not submitted yet'}</div>`;
    if (a && !editing.has(t.id)) return `<div class="hw">${shown(a)}<div class="hwft"><span class="hwst">&#10003; Submitted ${esc(when(a.at))} for your Lion Meeting</span><button class="link" type="button" data-hwedit="${esc(t.id)}">Change my answers</button></div></div>`;
    const d = drafts[t.id] || (a ? a.qa.map(x => x[1]) : []);
    return `<div class="hw">${t.ask.map((q, i) => `<label>${esc(q)}<textarea data-hw="${esc(t.id)}" data-hwi="${i}" placeholder="Write your answer here">${esc(d[i] || '')}</textarea></label>`).join('')}
      <div class="hwft"><button class="act" type="button" data-hwgo="${esc(t.id)}">${a ? 'Submit changes' : 'Submit'}</button><span class="hwst${msg[t.id] ? ' bad' : ''}" role="status" data-hwst="${esc(t.id)}">${esc(msg[t.id] || 'Goes to Jessie for your Lion Meeting.')}</span></div></div>`;
  }
  const base = window.taskRow;
  window.taskRow = taskRow = function(t, canTick){
    const h = base(t, canTick); if (!Array.isArray(t.ask) || !t.ask.length) return h;
    return h.replace('</b>', '</b><!--hw-->').replace(/<!--hw-->((?:<div style="margin-top:4px">[\s\S]*?<\/div>)?)/, (m, l) => l + box(t)); };

  // The week's homework with the answers, for the Lion Meeting. ts: the week's tasks plus older ones still open.
  window.ssHomeworkHtml = (p, ts) => {
    const hw = ts.filter(t => Array.isArray(t.ask) && t.ask.length); if (!hw.length) return '';
    const em = idOf(p), n = hw.filter(t => ansOf(em, t)).length;
    return `<div class="lcard"><h3>Homework and quiz answers<span class="note" style="font-weight:400;font-size:13px">${n} of ${hw.length} submitted</span></h3>${hw.map(t => { const a = ansOf(em, t);
      return `<div class="hwcard"><div><span class="st ${a ? 'y' : tDue(t) < today0() ? 'n' : 'p'}">${a ? 'Submitted' : tDue(t) < today0() ? 'Missing' : 'Not yet'}</span> <b>${esc(t.text)}</b>${a ? ` <span class="note">${esc(when(a.at))}</span>` : ''}</div>
        ${a ? `<div class="hw">${shown(a)}</div>` : ''}</div>`; }).join('')}</div>`;
  };

  const blur = () => { const a = document.activeElement; if (a && a.matches && a.matches('textarea')) a.blur(); };   // the page doesn't redraw while someone is typing
  const say = (id, m) => { msg[id] = m; document.querySelectorAll(`[data-hwst="${CSS.escape(id)}"]`).forEach(s => { s.textContent = m; s.className = 'hwst bad'; }); };
  async function submit(id, btn){
    const t = TASKS.find(x => x.id === id); if (!t || !ME_ID) return;
    const v = t.ask.map((q, i) => { const el = document.querySelector(`textarea[data-hw="${CSS.escape(id)}"][data-hwi="${i}"]`); return (el ? el.value : (drafts[id] || [])[i] || '').trim(); });
    const miss = v.findIndex(x => !x);
    if (miss >= 0){ say(id, t.ask.length > 1 ? 'Please answer every question first.' : 'Please write your answer first.'); const el = document.querySelector(`textarea[data-hw="${CSS.escape(id)}"][data-hwi="${miss}"]`); if (el) el.focus(); return; }
    btn.disabled = true; btn.textContent = 'Submitting…';
    const cur = PROG[ME_ID] || {}, key = 'tasks/' + id, today = ymd(today0());
    const nx = {...cur, answers: {...(cur.answers || {}), [id]: {task: t.text, due: t.due || '', qa: t.ask.map((q, i) => [q, v[i]]), at: new Date().toISOString()}},
      done: {...(cur.done || {}), [key]: true}, doneOn: {...(cur.doneOn || {}), [key]: ((cur.doneOn || {})[key]) || today}};
    try { await DB.collection('progress').doc(ME_ID).set(nx); }
    catch(e){ btn.disabled = false; btn.textContent = 'Submit'; say(id, 'That did not save. Check your connection and try again.'); return; }
    PROG[ME_ID] = nx; delete drafts[id]; delete msg[id]; keep(); editing.delete(id);
    if (!t.done && (EDIT || t.toEmail === ME_ID)) DB.collection('tasks').doc(id).update({done: true, doneOn: today}).catch(() => {});
    blur(); renderMe();
  }
  document.addEventListener('input', e => { const t = e.target; if (!t.dataset || !t.dataset.hw) return;
    const id = t.dataset.hw; if (!drafts[id]){ const a = ansOf(ME_ID, {id}); drafts[id] = a ? a.qa.map(x => x[1]) : []; }
    drafts[id][+t.dataset.hwi] = t.value; keep(); });
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-hwgo]'); if (g) return void submit(g.dataset.hwgo, g);
    const d = e.target.closest('[data-hwedit]'); if (d){ editing.add(d.dataset.hwedit); blur(); renderMe(); return; }
    const p = e.target.closest('[data-goperson]'); if (p){ const [who, tab] = p.dataset.goperson.split('|'); V.view = 'me'; V.me = V.leadMe = who; V.mt = tab || 'week'; V.lionWk = p.dataset.wk || ''; saveV(); renderMe(); window.scrollTo(0, 0); }
  });
  // Homework is checked off by submitting it, so a tick with nothing submitted points to the answer box instead.
  window.addEventListener('change', e => { const c = e.target; if (!c.dataset || !c.dataset.pdone || !c.checked || !c.dataset.pdone.startsWith('tasks/')) return;
    const id = c.dataset.pdone.slice(6), t = TASKS.find(x => x.id === id);
    if (!t || !Array.isArray(t.ask) || !t.ask.length || t.owner !== myPerson || ansOf(ME_ID, t)) return;
    e.stopImmediatePropagation(); c.checked = false; say(id, 'Write your answer and press Submit. That checks it off.');
    const el = document.querySelector(`textarea[data-hw="${CSS.escape(id)}"]`); if (el) el.focus(); }, true);
})();
