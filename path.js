// Growth path: an apprentice's whole skills checklist laid out by quarter, as an outline. One shared copy per apprentice, in
// settings/path_<email>, so the apprentice (as "my path") and their journeyman (as "what I'm teaching") always see the same list.
// Leaders edit an outline here, then build the quarter's goals and tasks from it. Shown under Position & files and in Quarter view.
(() => {
  let PATHS = {}, subbed = false, edit = '', draft = {}, msg = ''; const open = new Set();
  const css = document.createElement('style');
  css.textContent = `.gp details{border-top:1px solid var(--line);padding:8px 0}.gp details>summary{cursor:pointer;padding:4px 0}.gp ul{margin:2px 0 8px;padding-left:20px}.gp li{margin:4px 0;line-height:1.4}
    .gp .gk{font-weight:700;font-size:13px;color:var(--navy);margin-top:8px}.gp textarea,.gp input{width:100%;box-sizing:border-box;font:inherit;font-size:14px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink);margin:3px 0 8px}
    .gp ol{margin:6px 0 10px;padding-left:20px}.gp .btns{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:4px 0}`;
  document.head.appendChild(css);
  const busy = () => { const a = document.activeElement; return !!(a && a.closest && a.closest('.gp') && /TEXTAREA|INPUT/.test(a.tagName)); };
  const draw = () => { if (V.view === 'me' && !busy()) renderMe(); };
  function sub(){ if (subbed || typeof DB === 'undefined' || !DB) return; subbed = true;
    DB.collection('settings').onSnapshot(s => { const n = {}; s.docs.forEach(d => { if (d.id.startsWith('path_')) n[d.id] = d.data(); });
      if (JSON.stringify(n) === JSON.stringify(PATHS)) return; PATHS = JSON.parse(JSON.stringify(n)); draw(); }, () => {}); }
  const mine = p => { sub(); return Object.entries(PATHS).filter(([, x]) => p && (x.person === p || x.teacher === p)); };
  const rows = t => String(t || '').split(/\n+/).map(x => x.trim()).filter(Boolean);
  const count = s => rows(s.items).filter(x => !x.startsWith('#')).length;
  const list = s => { let h = '', on = false; rows(s.items).forEach(l => { const g = /^#+\s*(.+)$/.exec(l);
      if (g){ h += (on ? '</ul>' : '') + `<div class="gk">${esc(g[1])}</div>`; on = false; return; }
      if (!on){ h += '<ul>'; on = true; } h += `<li>${esc(l.replace(/^[-*]\s+/, ''))}</li>`; });
    return h ? h + (on ? '</ul>' : '') : '<p class="note">Nothing here yet.</p>'; };
  function stage(id, s){
    const key = id + '|' + s.k, can = EDIT && !COACH;
    if (can && edit === key){ const d = draft;
      return `<label class="note">Name<input type="text" data-gpf="name" value="${esc(d.name)}"></label><label class="note">Reviews and dates<input type="text" data-gpf="note" value="${esc(d.note)}"></label>
        <label class="note">Outline: one skill per line. Start a line with ## for a heading.<textarea data-gpf="items" rows="${Math.min(18, rows(d.items).length + 2)}">${esc(d.items)}</textarea></label>
        <div class="btns"><button class="act" type="button" data-gpsave>Save outline</button><button class="ghost" type="button" data-gpcancel>Cancel</button><span class="note" role="status">${esc(msg)}</span></div>`; }
    return `${s.note ? `<p class="note" style="margin:2px 0 4px">${esc(s.note)}</p>` : ''}${list(s)}${can ? `<button class="link" type="button" data-gpedit="${esc(key)}">Edit this outline</button>` : ''}`;
  }
  // Position & files: the whole path.
  window.ssPathHtml = p => mine(p).map(([id, x]) => { const t = x.teacher === p, own = p === myPerson;
    return `<div class="wk gp"><h3>${t ? `${own ? 'What I\u2019m teaching' : 'What ' + esc(p) + ' is teaching'} ${esc(x.person)}` : own ? 'My growth path' : esc(x.person) + '\u2019s growth path'}</h3>
      ${t ? `<ol><li>Early in the week, teach ${esc(x.person)} the skill on your checklist, and say why it\u2019s done that way.</li><li>By Thursday, ${esc(x.person)} shows you on their own.</li><li>Before the Lion Meeting, date what you taught on the paper checklist. Initial and date it as signed off only when it\u2019s done right, every time. Signed off does not mean unsupervised.</li></ol>` : ''}
      <p class="note" style="margin:0 0 6px">Every skill on the Apprentice Skills Checklist, by quarter. These are targets, not deadlines, and the jobs decide the order.</p>
      ${(x.stages || []).map(s => { const k = id + '|' + s.k; return `<details data-gp="${esc(k)}"${open.has(k) ? ' open' : ''}><summary><b>${esc(s.q)}: ${esc(s.name)}</b> <span class="note">${count(s)} skill${count(s) === 1 ? '' : 's'}</span> ${s.built ? '<span class="pill good">Planned</span>' : '<span class="pill mute">Outline</span>'}</summary>${stage(id, s)}</details>`; }).join('')}</div>`; }).join('');
  // Quarter view: the outline for a 2027 quarter that hasn't been built yet.
  window.ssPathQHtml = (p, q) => mine(p).map(([id, x]) => { const s = (x.stages || []).find(y => y.k === '2027q' + q); if (!s || s.built) return '';
    return `<div class="wk gp"><h3>${x.teacher === p ? 'Teaching ' + esc(x.person) : 'Learn Electrical Skills'}: ${esc(s.name)} <span class="pill mute">Outline</span></h3><p class="note" style="margin:0 0 4px">The weekly steps get built before this quarter starts.</p>${stage(id, s)}</div>`; }).join('');
  document.addEventListener('toggle', e => { const d = e.target; if (!d.dataset || !d.dataset.gp) return; d.open ? open.add(d.dataset.gp) : open.delete(d.dataset.gp); }, true);
  document.addEventListener('input', e => { const f = e.target.dataset && e.target.dataset.gpf; if (f) draft[f] = e.target.value; });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-gpedit],[data-gpcancel],[data-gpsave]'); if (!b || !EDIT || COACH) return;
    if (b.dataset.gpedit){ const [id, k] = b.dataset.gpedit.split('|'), s = PATHS[id].stages.find(y => y.k === k); edit = b.dataset.gpedit; msg = ''; draft = {name: s.name || '', note: s.note || '', items: s.items || ''}; renderMe(); return; }
    if (b.dataset.gpcancel !== undefined){ edit = ''; renderMe(); return; }
    const [id, k] = edit.split('|'); b.disabled = true;
    try { const now = (await DB.doc('settings/' + id).get()).data(), st = now.stages.map(y => y.k === k ? {...y, name: draft.name.trim(), note: draft.note.trim(), items: draft.items.trim()} : y);
      await DB.doc('settings/' + id).update({stages: st}); PATHS[id] = {...now, stages: st}; edit = ''; } catch(err){ msg = 'That did not save. Check your connection and try again.'; }
    renderMe();
  });
})();
